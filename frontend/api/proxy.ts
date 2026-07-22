export default async function handler(req, res) {
  // CORS Headers for the browser
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, ngrok-skip-browser-warning'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // Parse the incoming request
  const { targetUrl, payload, apiKey } = req.body;

  if (!targetUrl) {
    return res.status(400).json({ error: "Missing targetUrl" });
  }

  try {
    const headers = {
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true"
    };

    if (apiKey) {
      headers["Authorization"] = `Bearer ${apiKey}`;
    }

    // This fetch happens on Vercel's servers, completely bypassing the browser's CORS rules!
    const response = await fetch(targetUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });

    const responseText = await response.text();

    if (!response.ok) {
      return res.status(response.status).json({ error: `Ngrok/Colab Error: ${responseText}` });
    }

    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      data = { text: responseText };
    }

    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
