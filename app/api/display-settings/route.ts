import { NextRequest, NextResponse } from 'next/server';

// Sends the display-settings cookie back from the server. Safari keeps a cookie written by a page
// script for only seven days, but one set in a response keeps its full lifetime, so the reader's text
// size and contrast survive a long gap between visits. See app/utils/display-settings.ts.

const COOKIE_NAME = 'nb_display';
const COOKIE_MAX_AGE = 400 * 24 * 60 * 60;
// (three fields before the drawings could be stilled)
const VALUE = /^(?:sm|md|lg|xl|xxl)\.[01]\.[01](?:\.[01])?$/;

export function POST(request: NextRequest) {
  const response = new NextResponse(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  const value = request.cookies.get(COOKIE_NAME)?.value;
  if (value && VALUE.test(value)) {
    response.cookies.set(COOKIE_NAME, value, { path: '/', maxAge: COOKIE_MAX_AGE, sameSite: 'lax' });
  }
  return response;
}
