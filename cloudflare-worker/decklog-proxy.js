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

    if (url.pathname === '/img') {
      const p = (url.searchParams.get('p') || '').trim().replace(/^\/+/, '');
      if (!/^[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+\.(png|jpg|jpeg|webp)$/i.test(p)) {
        return new Response(JSON.stringify({ error: 'Invalid image path' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const upstream = await fetch(
        `https://cf-vanguard.com/wordpress/wp-content/images/cardlist/${p}`,
        {
          headers: {
            Referer: 'https://cf-vanguard.com/',
            'User-Agent': 'Mozilla/5.0',
          },
          cf: { cacheTtl: 604800, cacheEverything: true },
        }
      );

      return new Response(upstream.body, {
        status: upstream.status,
        headers: {
          ...corsHeaders,
          'Content-Type': upstream.headers.get('Content-Type') || 'image/png',
          'Cache-Control': 'public, max-age=604800',
        },
      });
    }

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
