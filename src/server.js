import express from 'express';
import urlsRouter from './routes/urls.js';

const app = express()
const PORT = process.env.PORT || 3000;

app.use(express.json());

// A test route to prove the server works
app.get('/health', (req, res) => {
    res.json({ status: 'ok'});
});

app.use(urlsRouter);

// express.json() throws on a malformed body: answer with JSON instead of an HTML error page
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Request body must be valid JSON' });
    }
    next(err);
});

app.listen(PORT, () => {
    console.log(`Server running at  http://localhost:${PORT}`);
});
