
export const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
};



export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  console.error("Server Error:", err);

  const requestedStatus = Number(err.statusCode || err.status);

const statusCode =
  Number.isInteger(requestedStatus) &&
  requestedStatus >= 400 &&
  requestedStatus <= 599
    ? requestedStatus
    : 500;

  const isInvalidJson =
    err instanceof SyntaxError &&
    err.status === 400 &&
    Object.prototype.hasOwnProperty.call(err, "body");

  const isPayloadTooLarge = err.type === "entity.too.large";

  let message = "Request failed";

  if (isInvalidJson) {
    message = "Invalid JSON request body";
  } else if (isPayloadTooLarge) {
    message = "Request body exceeds the 100 KB limit";
  } else if (statusCode >= 500) {
    message = "Internal server error";
  } else {
    message = err.message || message;
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};
