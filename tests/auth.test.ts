import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import {
  sameOrigin,
  authorized,
  createSession,
  schedulerAuthorized,
} from "../src/lib/auth";
test("same-origin writes support reverse-proxy internal bind addresses", () => {
  const request = new NextRequest("http://0.0.0.0:3000/api/chat", {
    method: "POST",
    headers: { host: "localhost:3000", origin: "http://localhost:3000" },
  });
  assert.notEqual(request.nextUrl.origin, request.headers.get("origin"));
  assert.equal(sameOrigin(request), true);
});
test("cross-origin and malformed-origin writes are rejected", () => {
  for (const origin of ["https://attacker.example", "null", "not a url"])
    assert.equal(
      sameOrigin(
        new NextRequest("https://demo.example/api/chat", {
          headers: { host: "demo.example", origin },
        }),
      ),
      false,
    );
});
test("sessions require a valid unmodified signature", () => {
  const token = createSession();
  assert.equal(
    authorized(
      new NextRequest("http://localhost", {
        headers: { cookie: `cr_operator=${token}` },
      }),
    ),
    true,
  );
  assert.equal(
    authorized(
      new NextRequest("http://localhost", {
        headers: { cookie: `cr_operator=${token}bad` },
      }),
    ),
    false,
  );
  assert.equal(authorized(new NextRequest("http://localhost")), false);
});
test("scheduler rejects absent and incorrect secrets", () => {
  process.env.SCHEDULER_TOKEN = "x".repeat(40);
  assert.equal(
    schedulerAuthorized(new NextRequest("https://demo.example/api/jobs/tick")),
    false,
  );
  assert.equal(
    schedulerAuthorized(
      new NextRequest("https://demo.example/api/jobs/tick", {
        headers: { authorization: "Bearer wrong" },
      }),
    ),
    false,
  );
  assert.equal(
    schedulerAuthorized(
      new NextRequest("https://demo.example/api/jobs/tick", {
        headers: { authorization: `Bearer ${"x".repeat(40)}` },
      }),
    ),
    true,
  );
});
