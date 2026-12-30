"use strict";

const express = require("express");
const { getState, putState } = require("../controllers/stateController");

const router = express.Router();

router.get("/", getState);
router.put("/", putState);

module.exports = router;
