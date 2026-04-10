const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycby1HESm7OOw-PL3N1tE0h22nvocKW8UFaj709p65FDpwv3Yl9fZ6a6kPfeGyIX9GkZY/exec";
const APPS_SCRIPT_TOKEN = "555";

function parseBody(req) {
  if (!req.body) return {};

  if (typeof req.body === "object") {
    return req.body;
  }

  if (Buffer.isBuffer(req.body)) {
    try {
      return JSON.parse(req.body.toString("utf8"));
    } catch (e) {
      return {};
    }
  }

  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch (e) {
      return {};
    }
  }

  return {};
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "只允許 POST"
    });
  }

  if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL.includes("把這裡改成")) {
    return res.status(500).json({
      success: false,
      message: "APPS_SCRIPT_URL 尚未設定"
    });
  }

  if (!APPS_SCRIPT_TOKEN || APPS_SCRIPT_TOKEN.includes("把這裡改成")) {
    return res.status(500).json({
      success: false,
      message: "APPS_SCRIPT_TOKEN 尚未設定"
    });
  }

  try {
    const body = parseBody(req);
    const rawText = String(body.rawText || "").trim();
    const userAgent = String(body.userAgent || "").trim();

    if (!rawText) {
      return res.status(400).json({
        success: false,
        message: "QR Code 內容為空"
      });
    }

    const upstreamResponse = await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify({
        token: APPS_SCRIPT_TOKEN,
        rawText,
        userAgent
      })
    });

    const upstreamText = await upstreamResponse.text();

    let upstreamData;
    try {
      upstreamData = JSON.parse(upstreamText);
    } catch (e) {
      return res.status(502).json({
        success: false,
        message: "Apps Script 回傳格式不是 JSON",
        raw: upstreamText
      });
    }

    if (!upstreamResponse.ok || !upstreamData.success) {
      return res.status(500).json({
        success: false,
        message: upstreamData.message || "Apps Script 寫入失敗"
      });
    }

    return res.status(200).json({
      success: true,
      rawText: upstreamData.rawText || rawText,
      url: upstreamData.url || "",
      message: "已成功寫入 Google Sheet"
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "伺服器錯誤"
    });
  }
};