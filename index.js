require('dotenv').config();
const express = require('express');
const http = require('http');
const connectDB = require('./config/db');

connectDB();

const app = express();
const server = http.createServer(app);

const { io, getOnlineAgentIds } = require('./socket').initSocket(server);
app.set('io', io);
app.set('getOnlineAgentIds', getOnlineAgentIds);

app.use(express.json());

app.use('/auth', require('./routes/auth'));
app.use('/tickets', require('./routes/tickets'));

app.get('/', (req, res) => {
  res.send('Customer Support API');
});

app.use((req, res) => {
  res.status(404).json({ message: 'Not found' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

module.exports = { app, server };