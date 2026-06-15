const express = require("express");

const router = express.Router();

const trainingController = require(
  "../controllers/trainingController"
);

router.post(
  "/start",
  trainingController.train
);

router.get(
  "/status",
  trainingController.status
);

module.exports = router;