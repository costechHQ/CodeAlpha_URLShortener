import { join } from 'node:path';
import express from 'express';
import urlsRouter from './routes/urls.js';

const app = express()
const PORT = process.env.PORT || 3000;

app.use(express.json());

// A test route to prove the server works
app.get('/health', (req, res) => {
    res.json({ status: 'ok'});
});

// the web page: public/index.html is served at /
app.use(express.static(join(import.meta.dir, '../public')));

app.use(urlsRouter);

// express.json() throws on a malformed body: answer with JSON instead of an HTML error page
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Request body must be valid JSON' });
    }
    // a path like /%E0%A4%A can't be decoded: Express marks it as a 400
    if (err instanceof URIError || err.status === 400) {
        return res.status(400).json({ error: 'Bad request: the URL is not valid' });
    }
    // anything else: never send the error text, stack trace or file paths to the client
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
});

// start listening only when run directly, not when a test imports the app
if (import.meta.main) {
    app.listen(PORT, () => {
        console.log(`Server running at  http://localhost:${PORT}`);
    });
}

export default app;
