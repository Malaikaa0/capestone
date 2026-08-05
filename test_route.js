// Simple test to check if route is registered correctly
const express = require('express');
const app = express();

// Simulate the widgets router
const widgetsRouter = express.Router();

// Middleware that runs for all routes
widgetsRouter.use((req, res, next) => {
  console.log('Middleware executed');
  next();
});

// GET / route
widgetsRouter.get('/', (req, res) => {
  console.log('GET / route executed');
  res.json({ message: 'List route' });
});

// GET /:id route
widgetsRouter.get('/:id', (req, res) => {
  console.log('GET /:id route executed');
  res.json({ message: 'Detail route', id: req.params.id });
});

// Mount router
app.use('/api/widgets', widgetsRouter);

// Start server
app.listen(3002, () => {
  console.log('Test server on 3002');
  console.log('Try: curl http://localhost:3002/api/widgets');
  console.log('Try: curl http://localhost:3002/api/widgets/123');
});
