var express = require("express");
var router = express.Router();

var {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require("../../utils/jwt");
const Users = require("../../models/users");
const UserRoutes = require("../../models/user_routes");

/**
 * @swagger
 * /v1/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: User login
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *            type: object
 *           properties:
 *            username:
 *             type: string
 *             minLength: 3
 *             maxLength: 50
 *            password:
 *             type: string
 *             minLength: 6
 *             maxLength: 50
 *     responses:
 *      200:
 *       description: Successful login
 *      400:
 *       description: Bad request
 *      401:
 *       description: Unauthorized
 *      500:
 *       description: Internal server error
 *
 * */
router.post("/login", async function (req, res, next) {
  var body = req.body;
  // Validate

  // Login
  const user = await Users.findOne({ username: body.username }).select(
    "+password"
  );

  if (!user) {
    return res.status(401).send({
      message: "Username or password is invalid",
    });
  }

  const isValidPassword = await user.comparePassword(body.password);
  if (!isValidPassword) {
    return res.status(401).send({
      message: "Username or password is invalid",
    });
  }

  // var selectedRouteId = user.selectedRouteId
  // if (!selectedRouteId) {
  //   const userRoute = await UserRoutes.findOne({ userId: user._id })
  // }
  //

  let accessToken = generateAccessToken(user);
  let refreshToken = generateRefreshToken(user);

  return res.status(200).send({
    accessToken: accessToken,
    refreshToken: refreshToken,
    expiresIn: process.env.ACCESS_TOKEN_EXPIRE,
  });
});

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     tags: [Auth]
 *   summary: Refresh access token
 *   requestBody:
 *    required: true
 *   content:
 *    application/json:
 *     schema:
 *      type: object
 */
router.post("/refresh", async function (req, res, next) {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(401).json({ message: "Refresh token is required" });
  }

  try {
    const userData = await verifyRefreshToken(refreshToken);

    let user = {
      username: userData.username,
      role: userData.role,
    };

    let newAccessToken = generateAccessToken(user);
    let newRefreshToken = generateRefreshToken(user);

    return res.status(200).json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      expiresIn: process.env.ACCESS_TOKEN_EXPIRE,
    });
  } catch (err) {
    console.error("Refresh token error:", err);
    res.status(403).json({ message: "Token verification failed" });
  }
});

module.exports = router;
