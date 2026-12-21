import 'dotenv/config';
import express from 'express';
import pool from './db/pool.js';
import userRoutes from './route/userRoutes.js';
import exerciseRoutes from './route/exerciseRoutes.js';
import workoutRoutes from './route/workoutRoutes.js';
import setRoutes from './route/setRoutes.js';
import requireAuth from './middleware/auth.js';


const app = express();
const port = process.env.PORT;

app.use(express.json());

app.use('/users', userRoutes);
app.use('/exercises',requireAuth, exerciseRoutes);
app.use('/workouts', requireAuth, workoutRoutes);
app.use('/sets', requireAuth, setRoutes);

app.get('/health', async(req, res,) => {
    const result = await pool.query('SELECT current_database()');
    res.status(200).json({
        status: 'OK',
        uptime: `${Math.round(process.uptime())} seconds`,
        database: result.rows
    })
})


app.use((req, res) => {
    res.status(404).json({
        error: 'Route not found'
    })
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