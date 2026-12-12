import test from "node:test";
import assert from "node:assert/strict";

import {
  forgotPassword,
  resetPassword
} from "../../src/controllers/auth.controller.js";

function createResponse() {
  return {
    statusCode: null,
    body: null,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(payload) {
      this.body = payload;
      return this;
    }
  };
}

test("forgotPassword rejects a missing email", async () => {
  const req = {
    body: {},
    organizationId: "org_test"
  };

  const res = createResponse();

  await forgotPassword(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.code, "INVALID_EMAIL");
});

test("resetPassword rejects an invalid token", async () => {
  const req = {
    body: {
      token: "invalid-token",
      newPassword: "newpassword123"
    },
    organizationId: "org_test"
  };

  const res = createResponse();

  await resetPassword(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.code, "INVALID_RESET_TOKEN");
});

test("resetPassword rejects a password shorter than 6 characters", async () => {
  const req = {
    body: {
      token: "a".repeat(64),
      newPassword: "12345"
    },
    organizationId: "org_test"
  };

  const res = createResponse();

  await resetPassword(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.code, "INVALID_PASSWORD");
});
