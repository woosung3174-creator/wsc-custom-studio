"""
WSC · CUSTOM STUDIO — '다른 상품 추가 문의' 게시판용 초경량 API 서버
====================================================================
Render 무료 웹서비스(1 워커 · 4 스레드)에서 바로 돌아가는 Flask 앱입니다.

프론트엔드(`js/config.js`의 `INQUIRY_API_URL`)와의 계약
  GET    {URL}              -> {"items": [{id, content, nick, createdAt}, ...]}  (최신순, 최대 200건)
  POST   {URL}              -> 본문 {content, nick}  -> 201 + 생성된 항목 {id, content, nick, createdAt}
  DELETE {URL}/<id>         -> X-Admin-Token 헤더가 ADMIN_TOKEN 환경변수와 같을 때만 삭제
  GET    /health            -> {"ok": true}

저장소
  - 환경변수 DATABASE_URL 이 있으면 -> PostgreSQL (psycopg2)
  - 없으면 -> 로컬 SQLite 파일 (DATA_DIR/inquiries.db, 기본값: server/data/inquiries.db)

환경변수
  PORT                               (Render가 자동 주입)
  ALLOWED_ORIGIN                     추가로 허용할 오리진 (쉼표 구분). 기본 GitHub Pages 오리진은 항상 허용
  ADMIN_TOKEN                        설정 시에만 DELETE 활성화
  DATABASE_URL                       PostgreSQL 연결 문자열 (있으면 자동 사용)
  DATA_DIR                           SQLite 저장 폴더 (기본: ./data)
  RATE_LIMIT_PER_IP                  IP별 10분 창 최대 등록 수 (기본 5)
  RATE_LIMIT_GLOBAL                  전체 10분 창 최대 등록 수 (기본 60)
  RATE_LIMIT_WINDOW_SECONDS          속도 제한 창(초) (기본 600)
  RATE_LIMIT_MIN_INTERVAL_SECONDS    같은 IP의 연속 등록 최소 간격(초) (기본 3)
"""

from __future__ import annotations

import hmac
import math
import os
import re
import sqlite3
import threading
import time
from collections import deque
from datetime import datetime, timezone
from typing import Optional

from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.middleware.proxy_fix import ProxyFix

# ---------------------------------------------------------------------------
# 상수
# ---------------------------------------------------------------------------
MAX_CONTENT_LEN = 1000          # 의견 최대 글자 수
MAX_NICK_LEN = 30               # 닉네임 최대 글자 수
DEFAULT_NICK = "익명"
LIST_LIMIT = 200                # GET /inquiries 최대 반환 건수
MAX_BODY_BYTES = 16 * 1024      # 요청 본문 상한 (16KB)

GITHUB_PAGES_ORIGIN = "https://woosung3174-creator.github.io"
LOCAL_ORIGIN_RE = re.compile(r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$")

# 개행(\n, \t)을 제외한 제어문자 제거용
_CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


# ---------------------------------------------------------------------------
# 유틸
# ---------------------------------------------------------------------------
def _now_iso() -> str:
    """UTC ISO-8601 문자열 (예: 2026-12-26T08:40:00.123Z)."""
    return (
        datetime.now(timezone.utc)
        .isoformat(timespec="milliseconds")
        .replace("+00:00", "Z")
    )


def _clean_text(value: str) -> str:
    """줄바꿈 정규화 + 제어문자 제거 + 양끝 공백 제거."""
    text = value.replace("\r\n", "\n").replace("\r", "\n")
    text = _CONTROL_CHARS_RE.sub("", text)
    return text.strip()


def _to_iso(value) -> str:
    """DB에서 읽은 created_at을 ISO-8601 UTC 문자열로 변환."""
    if isinstance(value, datetime):
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return (
            value.astimezone(timezone.utc)
            .isoformat(timespec="milliseconds")
            .replace("+00:00", "Z")
        )
    return str(value)


def _row_to_item(inquiry_id, content, nick, created_at) -> dict:
    return {
        "id": str(inquiry_id),
        "content": content,
        "nick": nick,
        "createdAt": _to_iso(created_at),
    }


def _env_int(name: str, default: int) -> int:
    raw = os.environ.get(name, "").strip()
    if not raw:
        return default
    try:
        return int(raw)
    except ValueError:
        return default


def _env_float(name: str, default: float) -> float:
    raw = os.environ.get(name, "").strip()
    if not raw:
        return default
    try:
        return float(raw)
    except ValueError:
        return default


# ---------------------------------------------------------------------------
# 저장소 (PostgreSQL 또는 SQLite)
# ---------------------------------------------------------------------------
class Store:
    """DATABASE_URL이 있으면 PostgreSQL, 없으면 로컬 SQLite를 사용하는 얇은 래퍼."""

    def __init__(self, database_url: str, data_dir: str):
        database_url = (database_url or "").strip()
        self.database_url = database_url
        self.dialect = "postgres" if database_url else "sqlite"
        self.data_dir = data_dir
        self._init_lock = threading.Lock()
        self._initialized = False

    # -- 연결 -------------------------------------------------------------
    def _connect(self):
        if self.dialect == "postgres":
            import psycopg2  # requirements.txt에 포함 (psycopg2-binary)

            return psycopg2.connect(self.database_url)
        os.makedirs(self.data_dir, exist_ok=True)
        db_path = os.path.join(self.data_dir, "inquiries.db")
        conn = sqlite3.connect(db_path, timeout=15)
        conn.execute("PRAGMA busy_timeout = 15000")
        return conn

    @property
    def _ph(self) -> str:
        """SQL 파라미터 플레이스홀더."""
        return "%s" if self.dialect == "postgres" else "?"

    # -- 스키마 초기화 (최초 사용 시 1회) ---------------------------------
    def init(self) -> None:
        if self._initialized:
            return
        with self._init_lock:
            if self._initialized:
                return
            conn = self._connect()
            try:
                cur = conn.cursor()
                if self.dialect == "postgres":
                    cur.execute(
                        """
                        CREATE TABLE IF NOT EXISTS inquiries (
                            id BIGSERIAL PRIMARY KEY,
                            content TEXT NOT NULL,
                            nick TEXT NOT NULL,
                            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                        )
                        """
                    )
                else:
                    cur.execute("PRAGMA journal_mode = WAL")
                    cur.execute(
                        """
                        CREATE TABLE IF NOT EXISTS inquiries (
                            id INTEGER PRIMARY KEY AUTOINCREMENT,
                            content TEXT NOT NULL,
                            nick TEXT NOT NULL,
                            created_at TEXT NOT NULL
                        )
                        """
                    )
                conn.commit()
            finally:
                conn.close()
            self._initialized = True

    # -- 조회 -------------------------------------------------------------
    def list(self, limit: int = LIST_LIMIT) -> list[dict]:
        self.init()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(
                "SELECT id, content, nick, created_at FROM inquiries "
                "ORDER BY id DESC LIMIT " + self._ph,
                (limit,),
            )
            rows = cur.fetchall()
            return [_row_to_item(*row) for row in rows]
        finally:
            conn.close()

    # -- 등록 -------------------------------------------------------------
    def add(self, content: str, nick: str) -> dict:
        self.init()
        conn = self._connect()
        try:
            cur = conn.cursor()
            if self.dialect == "postgres":
                cur.execute(
                    "INSERT INTO inquiries (content, nick) VALUES (%s, %s) "
                    "RETURNING id, content, nick, created_at",
                    (content, nick),
                )
                row = cur.fetchone()
            else:
                created_at = _now_iso()
                cur.execute(
                    "INSERT INTO inquiries (content, nick, created_at) VALUES (?, ?, ?)",
                    (content, nick, created_at),
                )
                row = (cur.lastrowid, content, nick, created_at)
            conn.commit()
            return _row_to_item(*row)
        finally:
            conn.close()

    # -- 삭제 -------------------------------------------------------------
    def delete(self, inquiry_id: int) -> bool:
        self.init()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute("DELETE FROM inquiries WHERE id = " + self._ph, (inquiry_id,))
            deleted = cur.rowcount > 0
            conn.commit()
            return deleted
        finally:
            conn.close()


# ---------------------------------------------------------------------------
# 속도 제한 (프로세스 메모리 기반 슬라이딩 윈도우)
# ---------------------------------------------------------------------------
class RateLimiter:
    """워커 1개 구성이므로 프로세스 메모리 카운트로 충분한 간단한 도배 방지.

    - IP별: window 초 동안 per_ip 회까지
    - 전체: window 초 동안 global_limit 회까지
    - 같은 IP 연속 등록: min_interval 초 이상 간격
    """

    def __init__(self, per_ip: int, global_limit: int, window: float, min_interval: float = 0.0):
        self.per_ip = max(0, per_ip)
        self.global_limit = max(0, global_limit)
        self.window = max(1.0, window)
        self.min_interval = max(0.0, min_interval)
        self._lock = threading.Lock()
        self._hits_by_ip: dict[str, deque] = {}
        self._global: deque = deque()

    @staticmethod
    def _prune(hits: deque, cutoff: float) -> None:
        while hits and hits[0] <= cutoff:
            hits.popleft()

    def check_and_record(self, key: str) -> Optional[float]:
        """허용되면 None, 제한되면 다시 시도까지 남은 초를 반환."""
        now = time.monotonic()
        cutoff = now - self.window
        with self._lock:
            self._prune(self._global, cutoff)
            hits = self._hits_by_ip.get(key)
            if hits is None:
                hits = deque()
                self._hits_by_ip[key] = hits
            self._prune(hits, cutoff)

            # 1) 같은 IP 연속 등록 최소 간격
            if self.min_interval > 0 and hits and (now - hits[-1]) < self.min_interval:
                return max(0.1, self.min_interval - (now - hits[-1]))
            # 2) IP별 창 제한
            if self.per_ip > 0 and len(hits) >= self.per_ip:
                return max(0.1, hits[0] + self.window - now)
            # 3) 전체 창 제한
            if self.global_limit > 0 and len(self._global) >= self.global_limit:
                return max(0.1, self._global[0] + self.window - now)

            hits.append(now)
            self._global.append(now)

            # 오래된 빈 IP 항목 정리 (메모리 누수 방지)
            if len(self._hits_by_ip) > 2000:
                stale = [k for k, v in self._hits_by_ip.items() if not v]
                for k in stale:
                    self._hits_by_ip.pop(k, None)
            return None


# ---------------------------------------------------------------------------
# 앱 팩토리
# ---------------------------------------------------------------------------
def _allowed_origins() -> list:
    """CORS 허용 오리진 목록. GitHub Pages 오리진은 항상 포함, ALLOWED_ORIGIN은 추가 허용."""
    origins: list = [GITHUB_PAGES_ORIGIN]
    extra = os.environ.get("ALLOWED_ORIGIN", "")
    for part in extra.split(","):
        part = part.strip().rstrip("/")
        if part and part not in origins:
            origins.append(part)
    origins.append(LOCAL_ORIGIN_RE)  # http://localhost:*, http://127.0.0.1:*
    return origins


def create_app() -> Flask:
    app = Flask(__name__)
    app.json.ensure_ascii = False  # 한글 그대로 응답
    app.config["MAX_CONTENT_LENGTH"] = MAX_BODY_BYTES  # 비정상적으로 큰 본문 차단 (413)

    # Render 같은 리버스 프록시 뒤에서 실제 클라이언트 IP 사용 (속도 제한 키)
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1)

    default_data_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
    data_dir = os.environ.get("DATA_DIR", "").strip() or default_data_dir
    store = Store(os.environ.get("DATABASE_URL", ""), data_dir)

    limiter = RateLimiter(
        per_ip=_env_int("RATE_LIMIT_PER_IP", 5),
        global_limit=_env_int("RATE_LIMIT_GLOBAL", 60),
        window=_env_float("RATE_LIMIT_WINDOW_SECONDS", 600.0),
        min_interval=_env_float("RATE_LIMIT_MIN_INTERVAL_SECONDS", 3.0),
    )

    CORS(
        app,
        resources={
            r"/*": {
                "origins": _allowed_origins(),
                "methods": ["GET", "POST", "DELETE", "OPTIONS"],
                "allow_headers": ["Content-Type", "Accept", "X-Admin-Token"],
                "expose_headers": ["Retry-After"],
                "max_age": 600,
            }
        },
    )

    # 앱 객체에 참조 보관 (테스트에서 접근용)
    app.extensions["wsc_store"] = store
    app.extensions["wsc_limiter"] = limiter

    # ------------------------------------------------------------------
    # 에러 핸들러 (API는 항상 JSON으로 응답)
    # ------------------------------------------------------------------
    @app.errorhandler(404)
    def _not_found(_e):
        return jsonify(error="요청한 경로를 찾을 수 없습니다."), 404

    @app.errorhandler(405)
    def _method_not_allowed(_e):
        return jsonify(error="허용되지 않은 메서드입니다."), 405

    @app.errorhandler(413)
    def _too_large(_e):
        return jsonify(error="요청 본문이 너무 큽니다."), 413

    @app.errorhandler(500)
    def _server_error(_e):
        return jsonify(error="서버 내부 오류가 발생했습니다."), 500

    # ------------------------------------------------------------------
    # 라우트
    # ------------------------------------------------------------------
    @app.get("/health")
    def health():
        return jsonify(ok=True)

    @app.get("/inquiries")
    def list_inquiries():
        try:
            items = store.list(LIST_LIMIT)
        except Exception:
            app.logger.exception("inquiries list failed")
            return jsonify(error="의견 목록을 불러오지 못했습니다."), 500
        resp = jsonify(items=items)
        resp.headers["Cache-Control"] = "no-store"
        return resp

    @app.post("/inquiries")
    def create_inquiry():
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify(error="JSON 본문이 필요합니다. (예: {\"content\": \"...\", \"nick\": \"...\"})"), 400

        raw_content = data.get("content")
        if not isinstance(raw_content, str):
            return jsonify(error="의견 내용(content)은 문자열이어야 합니다."), 400
        content = _clean_text(raw_content)
        if not content:
            return jsonify(error="의견 내용(content)을 입력해 주세요."), 400
        if len(content) > MAX_CONTENT_LEN:
            return jsonify(error=f"의견은 최대 {MAX_CONTENT_LEN}자까지 입력할 수 있습니다."), 400

        raw_nick = data.get("nick")
        if raw_nick is None:
            nick = ""
        elif isinstance(raw_nick, str):
            nick = _clean_text(raw_nick)
        else:
            return jsonify(error="닉네임(nick)은 문자열이어야 합니다."), 400
        if len(nick) > MAX_NICK_LEN:
            return jsonify(error=f"닉네임은 최대 {MAX_NICK_LEN}자까지 입력할 수 있습니다."), 400
        if not nick:
            nick = DEFAULT_NICK

        # 연속 도배 방지 (IP별 + 전체)
        client_ip = request.remote_addr or "unknown"
        retry_after = limiter.check_and_record(client_ip)
        if retry_after is not None:
            wait_seconds = int(math.ceil(retry_after))
            resp = jsonify(
                error="너무 빠르게 여러 번 등록했어요. 잠시 후 다시 시도해 주세요.",
                retryAfter=wait_seconds,
            )
            resp.headers["Retry-After"] = str(wait_seconds)
            return resp, 429

        try:
            item = store.add(content, nick)
        except Exception:
            app.logger.exception("inquiries add failed")
            return jsonify(error="의견을 저장하지 못했습니다."), 500
        return jsonify(item), 201

    @app.delete("/inquiries/<inquiry_id>")
    def delete_inquiry(inquiry_id: str):
        admin_token = os.environ.get("ADMIN_TOKEN", "").strip()
        if not admin_token:
            return jsonify(error="삭제 기능이 비활성화되어 있습니다. (ADMIN_TOKEN 미설정)"), 403

        given = request.headers.get("X-Admin-Token", "")
        if not given or not hmac.compare_digest(given.encode("utf-8"), admin_token.encode("utf-8")):
            return jsonify(error="관리자 토큰이 올바르지 않습니다."), 403

        try:
            target_id = int(inquiry_id)
        except (TypeError, ValueError):
            return jsonify(error="잘못된 id입니다."), 400
        if target_id <= 0:
            return jsonify(error="잘못된 id입니다."), 400

        try:
            deleted = store.delete(target_id)
        except Exception:
            app.logger.exception("inquiries delete failed")
            return jsonify(error="의견을 삭제하지 못했습니다."), 500
        if not deleted:
            return jsonify(error="해당 의견을 찾을 수 없습니다."), 404

        return jsonify(ok=True, deleted=str(target_id))

    return app


# gunicorn app:app 으로 사용
app = create_app()


if __name__ == "__main__":
    # 로컬 단독 실행: python app.py
    port = _env_int("PORT", 5000)
    app.run(host="0.0.0.0", port=port)
