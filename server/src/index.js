import 'dotenv/config';
import express from 'express';
import pool from './db/pool.js';


const app = express();
const port = process.env.PORT;

app.use(express.json());


app.get('/users', async (req, res, next) => {
    const result = await pool.query('SELECT * FROM users');
    res.json(result.rows);
})

// THE ERROR HANDLER: always last, always 4 parameters
app.use((err, req, res, next) => {
  console.error(err); // full details

  const status = err.status || 500

  res.status(status).json({
    error: status === 500 ? 'Something went wrong' : err.message
  });
});


app.listen(port, () => {
    console.log(`Running on ${port}`);
})