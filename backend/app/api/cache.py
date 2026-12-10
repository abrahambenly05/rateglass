from fastapi import Response

# Public rate data only changes after a sync, twice a day. Vercel's CDN keeps a successful
# response for 5 minutes (s-maxage), then may serve it for up to 10 more minutes while it fetches
# a fresh one in the background (stale-while-revalidate). Browsers always ask again (max-age=0).
# The CDN never caches requests that carry an Authorization header, so signed-in users always
# reach the API directly.
PUBLIC_CACHE_CONTROL = "public, max-age=0, s-maxage=300, stale-while-revalidate=600"


def cache_publicly(response: Response) -> None:
    """Lets shared caches such as Vercel's CDN store a successful response for a few minutes.

    Errors raised as HTTPException get a response of their own, without this header, so they
    are never cached.
    """
    response.headers["Cache-Control"] = PUBLIC_CACHE_CONTROL
