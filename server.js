import express from 'express';
import db from './db';

const app = express()
const PORT = process.env.PORT || 3000;

app.use(express.json());

// A test route to prove the server works
app.get('/health', (req, res) => {
    res.json({ status: 'ok'});
});

app.listen(PORT, () => {
    console.log(`Server running at  http://localhost:${PORT}`);
})