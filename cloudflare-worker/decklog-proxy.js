// Optional Free Cloudflare Worker Proxy for 5-char Bushiroad Deck Log Import
// Deploy once at https://dash.cloudflare.com (Free Workers tier) and paste URL in Deck Import modal.

export default {
  async fetch(request) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);
    const code = (url.searchParams.get('code') || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{4,10}$/.test(code)) {
      return new Response(JSON.stringify({ error: 'Invalid Deck Log code' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const upstream = await fetch(`https://decklog.bushiroad.com/system/app/api/view/${code}`, {
      method: 'POST',
      headers: {
        Referer: `https://decklog.bushiroad.com/view/${code}`,
        Origin: 'https://decklog.bushiroad.com',
        'User-Agent': 'Mozilla/5.0',
      },
    });

    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  },
};
