/*
  End-to-end check of a RUNNING server. It creates two throw-away accounts, tries the
  important safety rules, and deletes both accounts again.

    node scripts/smokeTest.js                                  (server running on port 5000)
    $env:BASE_URL="https://your-domain.com"; node scripts/smokeTest.js

  Run it against a test or development database. It never touches real users' data.
*/

const BASE = (process.env.BASE_URL || "http://localhost:5000").replace(/\/+$/, "");
const PASSWORD = "SmokeTest-123x";

let failures = 0;
const check = (name, pass, detail = "") => {
  if (!pass) failures += 1;
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${!pass && detail ? `   -> ${detail}` : ""}`);
};

const request = async (method, path, { cookie, json, form, headers = {} } = {}) => {
  const options = { method, headers: { ...headers } };
  if (cookie) options.headers.Cookie = cookie;
  if (json !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(json);
  }
  if (form) options.body = form;

  const response = await fetch(`${BASE}${path}`, options);
  const text = await response.text();
  let body = null;
  try {
    body = JSON.parse(text);
  } catch {
    body = null;
  }
  return { status: response.status, headers: response.headers, body, text };
};

const setCookieLines = (headers) => (headers.getSetCookie ? headers.getSetCookie() : []);
const sessionCookie = (headers) => {
  const line = setCookieLines(headers).find((item) => item.startsWith("omnibuddy_token="));
  return line ? line.split(";")[0] : "";
};

const register = async (label, stamp, extra = {}) => {
  const email = `smoke-${label}-${stamp}@example.test`;
  const response = await request("POST", "/api/auth/register", {
    json: { name: `Smoke ${label}`, email, password: PASSWORD, ...extra },
  });
  return { email, response, cookie: sessionCookie(response.headers) };
};

const run = async () => {
  console.log(`Smoke test against ${BASE}\n`);
  const stamp = Date.now().toString(36);
  const created = [];

  try {
    // ---------- Basics ----------
    const health = await request("GET", "/api/health");
    check("Health check answers", health.status === 200 && health.body?.success === true);
    check("Database is connected", health.body?.database === "connected", JSON.stringify(health.body?.database));

    const unknown = await request("GET", "/api/this-does-not-exist");
    check("Unknown API route gives a JSON 404", unknown.status === 404 && unknown.body?.success === false);

    // ---------- Security headers ----------
    const headers = health.headers;
    check("Header: nosniff is set", headers.get("x-content-type-options") === "nosniff");
    check("Header: X-Powered-By is hidden", !headers.get("x-powered-by"));
    check("Header: Content-Security-Policy is set", Boolean(headers.get("content-security-policy")));
    check("Header: Strict-Transport-Security is set", Boolean(headers.get("strict-transport-security")));

    // ---------- Registration and login ----------
    const weak = await request("POST", "/api/auth/register", {
      json: { name: "Weak", email: `smoke-weak-${stamp}@example.test`, password: "abc" },
    });
    check("A weak password is refused", weak.status === 400, `status ${weak.status}`);

    const A = await register("a", stamp, { role: "admin" }); // tries to sneak in the admin role
    if (!A.cookie) {
      check("Register user A", false, `status ${A.response.status}: ${A.response.body?.message || A.response.text.slice(0, 120)}`);
      return;
    }
    created.push(A);
    check("Register user A", A.response.status === 201);
    check("Sneaking in role=admin does not work", A.response.body?.user?.role === "user", `role is ${A.response.body?.user?.role}`);

    const flags = setCookieLines(A.response.headers).join(" ");
    check("Login cookie is HttpOnly", /HttpOnly/i.test(flags));
    check("Login cookie is SameSite=Lax", /SameSite=Lax/i.test(flags));
    if (BASE.startsWith("https://")) check("Login cookie is Secure on HTTPS", /;\s*Secure/i.test(flags));

    const B = await register("b", stamp);
    if (!B.cookie) {
      check("Register user B", false, `status ${B.response.status}`);
      return;
    }
    created.push(B);
    check("Register user B", B.response.status === 201);

    const me = await request("GET", "/api/auth/me", { cookie: A.cookie });
    check("A logged-in user can read their own profile", me.status === 200 && me.body?.user?.email === A.email);
    check("The password hash is never sent to the browser", !me.text.includes("passwordHash"));

    const noLogin = await request("GET", "/api/auth/me");
    check("No login cookie means 401", noLogin.status === 401);

    const wrong = await request("POST", "/api/auth/login", { json: { email: A.email, password: "WrongPass-999" } });
    check("Wrong password gives the same safe 401 message", wrong.status === 401 && wrong.body?.message === "Invalid email or password.");

    const inject = await request("POST", "/api/auth/login", { json: { email: { $gt: "" }, password: "x" } });
    check("A database-injection login attempt is refused", inject.status === 400, `status ${inject.status}`);

    const escalate = await request("PATCH", "/api/users/me", { cookie: A.cookie, json: { role: "admin" } });
    check("A user cannot promote themselves", escalate.status === 400, `status ${escalate.status}`);

    // ---------- Admin area ----------
    const admin = await request("GET", "/api/admin/overview", { cookie: A.cookie });
    check("A normal user is refused by the admin API (403)", admin.status === 403, `status ${admin.status}`);
    const adminAnon = await request("GET", "/api/admin/overview");
    check("A logged-out visitor is refused by the admin API (401)", adminAnon.status === 401, `status ${adminAnon.status}`);

    // ---------- Private data: user B must never reach user A's data ----------
    const conversation = await request("POST", "/api/conversations", { cookie: A.cookie, json: {} });
    const conversationId = conversation.body?.conversation?.id;
    check("A creates a conversation", conversation.status === 201 && Boolean(conversationId));

    if (conversationId) {
      const read = await request("GET", `/api/conversations/${conversationId}`, { cookie: B.cookie });
      check("B cannot open A's conversation (404)", read.status === 404, `status ${read.status}`);
      const messages = await request("GET", `/api/conversations/${conversationId}/messages`, { cookie: B.cookie });
      check("B cannot read A's messages (404)", messages.status === 404, `status ${messages.status}`);
      const remove = await request("DELETE", `/api/conversations/${conversationId}`, { cookie: B.cookie });
      check("B cannot delete A's conversation (404)", remove.status === 404, `status ${remove.status}`);
      const listB = await request("GET", "/api/conversations", { cookie: B.cookie });
      check("B's conversation list does not contain A's", listB.body?.pagination?.total === 0, `total ${listB.body?.pagination?.total}`);
    }

    const reminder = await request("POST", "/api/reminders", {
      cookie: A.cookie,
      json: { title: "Smoke reminder", remindAt: new Date(Date.now() + 86400000).toISOString() },
    });
    const reminderId = reminder.body?.reminder?.id;
    check("A creates a reminder", reminder.status === 201 && Boolean(reminderId), `status ${reminder.status}`);
    if (reminderId) {
      const edit = await request("PATCH", `/api/reminders/${reminderId}`, { cookie: B.cookie, json: { title: "hacked" } });
      check("B cannot edit A's reminder (404)", edit.status === 404, `status ${edit.status}`);
    }

    const memory = await request("POST", "/api/memories", {
      cookie: A.cookie,
      json: { content: "I like tea", category: "preference" },
    });
    const memoryId = memory.body?.memory?.id;
    check("A saves a memory", memory.status === 201 && Boolean(memoryId), `status ${memory.status}`);
    if (memoryId) {
      const del = await request("DELETE", `/api/memories/${memoryId}`, { cookie: B.cookie });
      check("B cannot delete A's memory (404)", del.status === 404, `status ${del.status}`);
    }

    // ---------- Uploads ----------
    const fakePdf = new FormData();
    fakePdf.append("displayName", "fake.pdf");
    fakePdf.append("file", new Blob(["this is not a real pdf"], { type: "application/pdf" }), "fake.pdf");
    const pdf = await request("POST", "/api/documents", { cookie: A.cookie, form: fakePdf });
    check("A fake PDF is rejected (422)", pdf.status === 422, `status ${pdf.status}: ${pdf.body?.message || ""}`);

    const fakeImage = new FormData();
    fakeImage.append("question", "What is this?");
    fakeImage.append("image", new Blob(["definitely not a picture, just text"], { type: "image/jpeg" }), "x.jpg");
    const image = await request("POST", "/api/images/analyze", { cookie: A.cookie, form: fakeImage });
    check("A text file pretending to be an image is rejected (400)", image.status === 400, `status ${image.status}: ${image.body?.message || ""}`);

    // ---------- Cross-site and webhook protection ----------
    const evil = await request("POST", "/api/auth/logout", { headers: { Origin: "https://evil.example" } });
    check("A request from another website is blocked (403)", evil.status === 403, `status ${evil.status}`);

    const webhook = await request("POST", "/api/webhooks/telegram", { json: { update_id: 1 } });
    check("A fake Telegram webhook is refused", webhook.status === 401 || webhook.status === 404, `status ${webhook.status}`);
  } finally {
    // ---------- Cleanup ----------
    for (const user of created) {
      const done = await request("DELETE", "/api/users/me", { cookie: user.cookie, json: { password: PASSWORD } });
      check(`Cleanup: delete ${user.email}`, done.status === 200, `status ${done.status}`);
    }
  }
};

run()
  .then(() => {
    console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) FAILED.`);
    process.exit(failures === 0 ? 0 : 1);
  })
  .catch((error) => {
    console.error(`\nThe test could not finish: ${error.message}`);
    console.error("Is the server running? Did you set BASE_URL correctly?");
    process.exit(1);
  });