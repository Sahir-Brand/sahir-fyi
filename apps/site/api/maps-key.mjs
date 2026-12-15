// Hands the campus map its Google Maps key, so the key is never in the repo.
// Set MAPS_KEY in this project's Environment Variables on Vercel. Without it the map has no Street View button.
// A key used in a web page can always be read there: what protects it is the limit to our own addresses, set at Google.
export function GET() {
  return Response.json({ key: process.env.MAPS_KEY || null }, { headers: { 'Cache-Control': 'no-store' } });
}
