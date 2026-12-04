const express = require('express');
const cors = require('cors');
const client = require('prom-client');

const app = express();
const PORT = process.env.PORT || 5000;

// Prometheus metrics registry
const register = new client.Registry();

client.collectDefaultMetrics({ register });

// Count HTTP requests
const httpRequestsTotal = new client.Counter({
  name: 'campusfix_http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register]
});

// Measure HTTP response time
const httpRequestDuration = new client.Histogram({
  name: 'campusfix_http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.3, 0.5, 1, 2, 5],
  registers: [register]
});

app.use(cors());
app.use(express.json());

// HTTP monitoring middleware
app.use((req, res, next) => {
  if (req.path === '/metrics') {
    return next();
  }

  const start = process.hrtime();

  res.on('finish', () => {
    const duration = process.hrtime(start);
    const durationSeconds = duration[0] + duration[1] / 1e9;

    const route = req.route
      ? req.baseUrl + req.route.path
      : req.path;

    const labels = {
      method: req.method,
      route,
      status_code: String(res.statusCode)
    };

    httpRequestsTotal.inc(labels);
    httpRequestDuration.observe(labels, durationSeconds);
  });

  next();
});

let nextId = 4;
let issues = [
  {
    id: 1,
    title: 'Broken classroom light',
    location: 'Block A, Room 12',
    category: 'Electrical',
    description: 'The ceiling light is not working.',
    status: 'Pending',
    createdAt: new Date().toISOString()
  },
  {
    id: 2,
    title: 'Leaking water tap',
    location: 'Library, Ground Floor',
    category: 'Plumbing',
    description: 'Water keeps leaking from the sink tap.',
    status: 'In Progress',
    createdAt: new Date().toISOString()
  },
  {
    id: 3,
    title: 'Damaged desk',
    location: 'Block B, Room 4',
    category: 'Furniture',
    description: 'One desk is broken and needs repair.',
    status: 'Resolved',
    createdAt: new Date().toISOString()
  }
];

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'campusfix-backend' });
});

// Prometheus metrics endpoint
app.get('/metrics', async (_req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.get('/api/issues', (_req, res) => {
  res.json({ count: issues.length, issues });
});

app.post('/api/issues', (req, res) => {
  const { title, location, category, description } = req.body || {};

  if (![title, location, category, description].every(
    value => typeof value === 'string' && value.trim()
  )) {
    return res.status(400).json({
      message: 'title, location, category and description are required.'
    });
  }

  const issue = {
    id: nextId++,
    title: title.trim(),
    location: location.trim(),
    category: category.trim(),
    description: description.trim(),
    status: 'Pending',
    createdAt: new Date().toISOString()
  };

  issues.unshift(issue);

  res.status(201).json({
    message: 'Issue reported successfully.',
    issue
  });
});

app.patch('/api/issues/:id/status', (req, res) => {
  const allowed = ['Pending', 'In Progress', 'Resolved'];

  const issue = issues.find(
    item => item.id === Number(req.params.id)
  );

  if (!issue) {
    return res.status(404).json({ message: 'Issue not found.' });
  }

  if (!allowed.includes(req.body.status)) {
    return res.status(400).json({
      message: `status must be one of: ${allowed.join(', ')}`
    });
  }

  issue.status = req.body.status;

  res.json({
    message: 'Issue status updated.',
    issue
  });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Internal server error.' });
});

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CampusFix API listening on ${PORT}`);
  });
}

module.exports = app;
