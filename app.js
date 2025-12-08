const dotenv = require('dotenv');
const path = require('path');

// Load environment-specific .env file
const envFiles = {
  uat: '.env.uat',
  production: '.env.production',
};
const envFile = envFiles[process.env.NODE_ENV] || '.env';
const envPath = path.join(__dirname, envFile);
dotenv.config({ path: envPath });

const createError = require('http-errors');
const express = require('express');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const cors = require('cors');

const timeout = require('connect-timeout');

const connectDB = require('./infra/db');

connectDB()

require('@/cache');

const v1Router = require('@/routes/v1');
const healthRouter = require('@/routes/health');

const app = express();

app.use(cors());

app.use(express.json());

app.use(timeout(process.env.ENVIRONMENT !== 'production' ? '60s' : '10s'))


// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/health', healthRouter);
app.use('/v1', v1Router);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;
