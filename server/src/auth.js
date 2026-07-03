// Authentication middleware.
//
// With AUTH0_DOMAIN + AUTH0_AUDIENCE set, requests must carry a valid Auth0
// bearer token (validated via JWKS by express-oauth2-jwt-bearer) and the
// user identity is the token's `sub` claim.
//
// Without them — local dev / tests without an Auth0 tenant — the identity is
// taken from the `x-demo-sub` header instead, matching the frontend's demo
// login mode. Never deploy without Auth0 configured.

import { auth } from "express-oauth2-jwt-bearer";
import { User } from "./models/User.js";

const AUTH0_DOMAIN = process.env.AUTH0_DOMAIN;
const AUTH0_AUDIENCE = process.env.AUTH0_AUDIENCE;

export const auth0Enabled = Boolean(AUTH0_DOMAIN && AUTH0_AUDIENCE);

export const authenticate = auth0Enabled
  ? [
      auth({
        issuerBaseURL: `https://${AUTH0_DOMAIN}/`,
        audience: AUTH0_AUDIENCE,
      }),
      (req, _res, next) => {
        req.userSub = req.auth.payload.sub;
        next();
      },
    ]
  : [
      (req, res, next) => {
        const sub = req.headers["x-demo-sub"];
        if (!sub) return res.status(401).json({ error: "Não autenticado" });
        req.userSub = sub;
        next();
      },
    ];

// Attaches the User document (or null) for the authenticated identity.
export const loadUser = async (req, _res, next) => {
  try {
    req.user = await User.findOne({ sub: req.userSub });
    next();
  } catch (err) {
    next(err);
  }
};

// For routes that only make sense after onboarding.
export const requireProfile = (req, res, next) => {
  if (!req.user) {
    return res.status(400).json({ error: "Complete seu perfil primeiro" });
  }
  next();
};

// Accounts frozen by moderation (see models/Report.js) are locked out of
// everything except GET /users/me — the client uses that to show the
// suspension screen.
export const rejectFrozen = (req, res, next) => {
  if (req.user?.frozen) {
    return res.status(403).json({
      error: "Sua conta está suspensa enquanto nossa equipe faz uma revisão",
    });
  }
  next();
};
