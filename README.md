# CodeAlpha URL Shortener

A small URL shortener: paste a long link, get a short one, and see how many times it was clicked. It has a JSON API and a simple web page. Built for the CodeAlpha Backend Development internship.

## Tech stack

- [Bun](https://bun.com) (runtime and test runner)
- Express 5
- SQLite through `bun:sqlite`
- Plain HTML and JavaScript for the web page

## Install and run

```bash
bun install
bun run dev     # restarts on file changes
bun run start   # runs once
```

Open <http://localhost:3000> for the web page. Set `PORT` to use a different port (`PORT=4000 bun run dev`).

The database file `urls.db` is created on first run, in the folder you start the server from.

## Endpoints

The examples use Git Bash syntax. Codes and dates will differ on your machine.

### `GET /health`

```bash
curl http://localhost:3000/health
```

`200`

```json
{ "status": "ok" }
```

### `POST /api/shorten`

Takes an `http` or `https` URL.

```bash
curl -X POST http://localhost:3000/api/shorten \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://example.com/a/long/page"}'
```

`201` for a new URL, `200` with the same code if it was shortened before:

```json
{
  "code": "aB3xY9",
  "short_url": "http://localhost:3000/aB3xY9",
  "original_url": "https://example.com/a/long/page"
}
```

`400` if the URL is missing or not `http`/`https`:

```json
{ "error": "Please provide a valid http or https URL" }
```

`400` if the body is not valid JSON:

```json
{ "error": "Request body must be valid JSON" }
```

### `GET /:code`

Redirects to the original URL and adds 1 to its click count.

```bash
curl -i http://localhost:3000/aB3xY9
```

`302`

```
HTTP/1.1 302 Found
Location: https://example.com/a/long/page
```

`404` if the code does not exist:

```json
{ "error": "Short URL not found" }
```

`400` if the path is not a valid URL, for example `/%E0%A4%A` (a broken `%` sequence):

```bash
curl -i --path-as-is http://localhost:3000/%E0%A4%A
```

```json
{ "error": "Bad request: the URL is not valid" }
```

The same `400` applies to `/api/stats/:code`. Unexpected server errors return `500` `{ "error": "Something went wrong" }` with no file paths or stack trace; the details go only to the server log.

### `GET /api/stats/:code`

```bash
curl http://localhost:3000/api/stats/aB3xY9
```

`200` (`created_at` is in UTC):

```json
{
  "code": "aB3xY9",
  "original_url": "https://example.com/a/long/page",
  "clicks": 1,
  "created_at": "2026-12-15 05:29:31"
}
```

`404` if the code does not exist:

```json
{ "error": "Short URL not found" }
```

## Tests

```bash
bun test
```

The tests use an in-memory database, so your `urls.db` is not touched.

## Project layout

```
public/          web page
src/server.js    Express app
src/db.js        SQLite connection and table
src/routes/      API routes
src/utils/       code generator and URL validator
tests/           bun tests
```
