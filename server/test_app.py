"""WSC 의견 게시판 API 서버 테스트 (Flask test_client · unittest).

실행:  cd server && python -m unittest -v
"""

import os
import shutil
import tempfile
import unittest
from datetime import datetime

import app as app_module

GH_ORIGIN = "https://woosung3174-creator.github.io"


class BaseApiTest(unittest.TestCase):
    env_overrides = {}

    def setUp(self):
        self._old_env = dict(os.environ)
        self.tmpdir = tempfile.mkdtemp(prefix="wsc-inq-")
        os.environ["DATA_DIR"] = self.tmpdir
        os.environ.pop("DATABASE_URL", None)
        os.environ.pop("ADMIN_TOKEN", None)
        os.environ["ALLOWED_ORIGIN"] = GH_ORIGIN
        os.environ["RATE_LIMIT_PER_IP"] = "100"
        os.environ["RATE_LIMIT_GLOBAL"] = "1000"
        os.environ["RATE_LIMIT_WINDOW_SECONDS"] = "600"
        os.environ["RATE_LIMIT_MIN_INTERVAL_SECONDS"] = "0"
        os.environ.update(self.env_overrides)
        self.app = app_module.create_app()
        self.client = self.app.test_client()

    def tearDown(self):
        os.environ.clear()
        os.environ.update(self._old_env)
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    # helpers
    def post(self, payload=None, headers=None, ip=None):
        h = {"Content-Type": "application/json"}
        if headers:
            h.update(headers)
        if ip:
            h["X-Forwarded-For"] = ip
        return self.client.post("/inquiries", json=payload, headers=h)

    def get_list(self, headers=None):
        res = self.client.get("/inquiries", headers=headers or {})
        self.assertEqual(res.status_code, 200)
        return res.get_json()["items"]


class HealthAndListTests(BaseApiTest):
    def test_health_ok(self):
        res = self.client.get("/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json(), {"ok": True})

    def test_empty_list(self):
        res = self.client.get("/inquiries")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json(), {"items": []})

    def test_unknown_route_returns_json_404(self):
        res = self.client.get("/nope")
        self.assertEqual(res.status_code, 404)
        self.assertIn("error", res.get_json())

    def test_get_list_no_store_cache_header(self):
        res = self.client.get("/inquiries")
        self.assertEqual(res.headers.get("Cache-Control"), "no-store")

    def test_list_limited_to_200_newest_first(self):
        store = self.app.extensions["wsc_store"]
        for i in range(205):
            store.add("의견 %03d" % i, "테스터")
        items = self.get_list()
        self.assertEqual(len(items), 200)
        self.assertEqual(items[0]["content"], "의견 204")
        self.assertEqual(items[-1]["content"], "의견 005")


class CreateInquiryTests(BaseApiTest):
    def test_create_korean_with_nick(self):
        res = self.post({"content": "  원피스 카드용 스탠드도 만들어 주세요!  ", "nick": " 우성 "})
        self.assertEqual(res.status_code, 201)
        item = res.get_json()
        self.assertEqual(item["content"], "원피스 카드용 스탠드도 만들어 주세요!")
        self.assertEqual(item["nick"], "우성")
        self.assertIsInstance(item["id"], str)
        self.assertTrue(item["id"])
        # createdAt 은 UTC ISO-8601 (Z) 로 파싱 가능해야 함
        self.assertTrue(item["createdAt"].endswith("Z"))
        datetime.fromisoformat(item["createdAt"].replace("Z", "+00:00"))
        # 한글이 ensure_ascii 없이 그대로 내려오는지
        self.assertIn("원피스", res.get_data(as_text=True))

        items = self.get_list()
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0], item)

    def test_nick_blank_or_missing_defaults_to_anonymous(self):
        for payload in (
            {"content": "닉네임 없음"},
            {"content": "빈 닉네임", "nick": ""},
            {"content": "공백 닉네임", "nick": "   "},
            {"content": "null 닉네임", "nick": None},
        ):
            res = self.post(payload)
            self.assertEqual(res.status_code, 201, payload)
            self.assertEqual(res.get_json()["nick"], "익명")

    def test_newlines_and_crlf_normalized(self):
        res = self.post({"content": "첫 줄\r\n둘째 줄\r셋째 줄\n넷째 줄", "nick": "줄바꿈"})
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.get_json()["content"], "첫 줄\n둘째 줄\n셋째 줄\n넷째 줄")

    def test_list_newest_first(self):
        for text in ("첫 번째", "두 번째", "세 번째"):
            self.assertEqual(self.post({"content": text}).status_code, 201)
        items = self.get_list()
        self.assertEqual([it["content"] for it in items], ["세 번째", "두 번째", "첫 번째"])

    def test_content_max_boundary(self):
        ok = self.post({"content": "가" * 1000, "nick": "가" * 30})
        self.assertEqual(ok.status_code, 201)
        too_long_content = self.post({"content": "가" * 1001})
        self.assertEqual(too_long_content.status_code, 400)
        self.assertIn("error", too_long_content.get_json())
        too_long_nick = self.post({"content": "정상", "nick": "가" * 31})
        self.assertEqual(too_long_nick.status_code, 400)

    def test_validation_errors(self):
        bad_payloads = [
            {},                                    # content 없음
            {"content": ""},                       # 빈 값
            {"content": "   \n\t  "},              # 공백만
            {"content": 123},                      # 문자열 아님
            {"content": ["목록"]},                 # 문자열 아님
            {"content": "정상", "nick": 5},         # nick 문자열 아님
        ]
        for payload in bad_payloads:
            res = self.post(payload)
            self.assertEqual(res.status_code, 400, payload)
            self.assertIn("error", res.get_json())
        # 저장된 항목이 없어야 함
        self.assertEqual(self.get_list(), [])

    def test_invalid_json_body(self):
        res = self.client.post("/inquiries", data="not json", content_type="application/json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("error", res.get_json())
        res = self.client.post("/inquiries", json=["배열은 안 돼요"])
        self.assertEqual(res.status_code, 400)
        res = self.client.post("/inquiries", data="content=plain", content_type="application/x-www-form-urlencoded")
        self.assertEqual(res.status_code, 400)

    def test_oversized_body_rejected(self):
        res = self.post({"content": "가" * 20000})
        self.assertEqual(res.status_code, 413)
        self.assertIn("error", res.get_json())


class CorsTests(BaseApiTest):
    def test_preflight_post_from_github_pages(self):
        res = self.client.options(
            "/inquiries",
            headers={
                "Origin": GH_ORIGIN,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type, x-admin-token",
            },
        )
        self.assertIn(res.status_code, (200, 204))
        self.assertEqual(res.headers.get("Access-Control-Allow-Origin"), GH_ORIGIN)
        allow_methods = (res.headers.get("Access-Control-Allow-Methods") or "").upper()
        for m in ("GET", "POST", "DELETE", "OPTIONS"):
            self.assertIn(m, allow_methods)
        allow_headers = (res.headers.get("Access-Control-Allow-Headers") or "").lower()
        self.assertIn("content-type", allow_headers)
        self.assertIn("x-admin-token", allow_headers)

    def test_preflight_delete_with_admin_token_header(self):
        res = self.client.options(
            "/inquiries/1",
            headers={
                "Origin": GH_ORIGIN,
                "Access-Control-Request-Method": "DELETE",
                "Access-Control-Request-Headers": "x-admin-token",
            },
        )
        self.assertIn(res.status_code, (200, 204))
        self.assertEqual(res.headers.get("Access-Control-Allow-Origin"), GH_ORIGIN)
        self.assertIn("DELETE", (res.headers.get("Access-Control-Allow-Methods") or "").upper())
        self.assertIn("x-admin-token", (res.headers.get("Access-Control-Allow-Headers") or "").lower())

    def test_actual_get_and_post_carry_cors_origin(self):
        res = self.client.get("/inquiries", headers={"Origin": GH_ORIGIN})
        self.assertEqual(res.headers.get("Access-Control-Allow-Origin"), GH_ORIGIN)
        res = self.post({"content": "CORS 확인"}, headers={"Origin": GH_ORIGIN})
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.headers.get("Access-Control-Allow-Origin"), GH_ORIGIN)

    def test_localhost_dev_origin_allowed(self):
        for origin in ("http://localhost:5500", "http://127.0.0.1:8000", "http://localhost:3000"):
            res = self.client.get("/inquiries", headers={"Origin": origin})
            self.assertEqual(res.headers.get("Access-Control-Allow-Origin"), origin, origin)

    def test_disallowed_origin_gets_no_cors_header(self):
        res = self.client.get("/inquiries", headers={"Origin": "https://evil.example"})
        self.assertIsNone(res.headers.get("Access-Control-Allow-Origin"))
        res = self.client.options(
            "/inquiries",
            headers={
                "Origin": "https://evil.example",
                "Access-Control-Request-Method": "POST",
            },
        )
        self.assertIsNone(res.headers.get("Access-Control-Allow-Origin"))


class CustomAllowedOriginTests(BaseApiTest):
    env_overrides = {"ALLOWED_ORIGIN": "https://wsc-custom.studio, https://woosung3174-creator.github.io"}

    def test_extra_origin_and_github_pages_both_allowed(self):
        for origin in ("https://wsc-custom.studio", GH_ORIGIN, "http://localhost:5500"):
            res = self.client.get("/inquiries", headers={"Origin": origin})
            self.assertEqual(res.headers.get("Access-Control-Allow-Origin"), origin, origin)


class DeleteTests(BaseApiTest):
    def _create(self, text="지울 의견"):
        res = self.post({"content": text, "nick": "삭제테스트"})
        self.assertEqual(res.status_code, 201)
        return res.get_json()["id"]

    def test_delete_disabled_when_admin_token_unset(self):
        target_id = self._create()
        res = self.client.delete("/inquiries/" + target_id, headers={"X-Admin-Token": "anything"})
        self.assertEqual(res.status_code, 403)
        self.assertEqual(len(self.get_list()), 1)

    def test_delete_with_admin_token(self):
        os.environ["ADMIN_TOKEN"] = "s3cret-token"
        app2 = app_module.create_app()
        client = app2.test_client()
        res = client.post("/inquiries", json={"content": "지울 의견", "nick": "관리자"}, headers={"Content-Type": "application/json"})
        self.assertEqual(res.status_code, 201)
        target_id = res.get_json()["id"]

        # 토큰 없음 / 틀림 -> 403, 삭제 안 됨
        self.assertEqual(client.delete("/inquiries/" + target_id).status_code, 403)
        self.assertEqual(
            client.delete("/inquiries/" + target_id, headers={"X-Admin-Token": "wrong"}).status_code, 403
        )
        self.assertEqual(len(client.get("/inquiries").get_json()["items"]), 1)

        # 올바른 토큰 -> 200, 실제 삭제
        res = client.delete("/inquiries/" + target_id, headers={"X-Admin-Token": "s3cret-token"})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json(), {"ok": True, "deleted": target_id})
        self.assertEqual(client.get("/inquiries").get_json()["items"], [])

        # 이미 지운 id -> 404, 잘못된 id -> 400
        res = client.delete("/inquiries/" + target_id, headers={"X-Admin-Token": "s3cret-token"})
        self.assertEqual(res.status_code, 404)
        res = client.delete("/inquiries/abc", headers={"X-Admin-Token": "s3cret-token"})
        self.assertEqual(res.status_code, 400)
        res = client.delete("/inquiries/0", headers={"X-Admin-Token": "s3cret-token"})
        self.assertEqual(res.status_code, 400)

    def test_delete_preflight_not_blocked_by_missing_token(self):
        # preflight(OPTIONS)는 토큰 없이도 통과해야 브라우저가 DELETE 를 보낼 수 있음
        res = self.client.options(
            "/inquiries/1",
            headers={
                "Origin": GH_ORIGIN,
                "Access-Control-Request-Method": "DELETE",
                "Access-Control-Request-Headers": "x-admin-token",
            },
        )
        self.assertIn(res.status_code, (200, 204))


class PerIpRateLimitTests(BaseApiTest):
    env_overrides = {
        "RATE_LIMIT_PER_IP": "2",
        "RATE_LIMIT_GLOBAL": "100",
        "RATE_LIMIT_MIN_INTERVAL_SECONDS": "0",
        "RATE_LIMIT_WINDOW_SECONDS": "600",
    }

    def test_per_ip_limit_and_other_ip_not_limited(self):
        self.assertEqual(self.post({"content": "1"}, ip="203.0.113.1").status_code, 201)
        self.assertEqual(self.post({"content": "2"}, ip="203.0.113.1").status_code, 201)
        res = self.post({"content": "3"}, ip="203.0.113.1")
        self.assertEqual(res.status_code, 429)
        self.assertIn("error", res.get_json())
        self.assertGreater(int(res.headers.get("Retry-After")), 0)
        self.assertGreater(res.get_json()["retryAfter"], 0)

        # 다른 IP 는 계속 등록 가능
        res = self.post({"content": "다른 사람"}, ip="203.0.113.2")
        self.assertEqual(res.status_code, 201)

    def test_invalid_request_does_not_consume_quota(self):
        self.assertEqual(self.post({"content": ""}, ip="203.0.113.7").status_code, 400)
        self.assertEqual(self.post({"content": ""}, ip="203.0.113.7").status_code, 400)
        self.assertEqual(self.post({"content": "정상 1"}, ip="203.0.113.7").status_code, 201)
        self.assertEqual(self.post({"content": "정상 2"}, ip="203.0.113.7").status_code, 201)


class MinIntervalRateLimitTests(BaseApiTest):
    env_overrides = {
        "RATE_LIMIT_PER_IP": "10",
        "RATE_LIMIT_GLOBAL": "100",
        "RATE_LIMIT_MIN_INTERVAL_SECONDS": "5",
        "RATE_LIMIT_WINDOW_SECONDS": "600",
    }

    def test_rapid_repeat_from_same_ip_blocked(self):
        self.assertEqual(self.post({"content": "첫 글"}, ip="198.51.100.1").status_code, 201)
        res = self.post({"content": "곧바로 또"}, ip="198.51.100.1")
        self.assertEqual(res.status_code, 429)
        # 다른 IP 는 영향 없음
        self.assertEqual(self.post({"content": "다른 IP"}, ip="198.51.100.2").status_code, 201)


class GlobalRateLimitTests(BaseApiTest):
    env_overrides = {
        "RATE_LIMIT_PER_IP": "10",
        "RATE_LIMIT_GLOBAL": "2",
        "RATE_LIMIT_MIN_INTERVAL_SECONDS": "0",
        "RATE_LIMIT_WINDOW_SECONDS": "600",
    }

    def test_global_limit_blocks_new_ip(self):
        self.assertEqual(self.post({"content": "1"}, ip="198.51.100.11").status_code, 201)
        self.assertEqual(self.post({"content": "2"}, ip="198.51.100.12").status_code, 201)
        res = self.post({"content": "3"}, ip="198.51.100.13")
        self.assertEqual(res.status_code, 429)
        self.assertGreater(int(res.headers.get("Retry-After")), 0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
