const swaggerJSDoc = require("swagger-jsdoc");

const swaggerDefinition = {
  openapi: "3.1.0",
  info: {
    title: "TC Express Scanner Service API",
    version: "1.0.0",
    description: "API docs for TC Express Scanner Service",
  },
  servers: [
    {
      url: `http://localhost:${process.env.PORT || 3001}`,
      description: "Development server",
    },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
  },
};

const options = {
  definition: swaggerDefinition,
  apis: ["./routes/v1/*.js", "./app.js"],
};

const swaggerSpec = swaggerJSDoc(options);
module.exports = swaggerSpec;