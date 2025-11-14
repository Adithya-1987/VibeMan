/**
 * Utility function for consistent API responses
 */

export const successResponse = (data, status = 200) => {
  return new Response(JSON.stringify({
    success: true,
    data
  }), {
    status,
    headers: {
      'Content-Type': 'application/json'
    }
  });
};

export const errorResponse = (message, status = 400, details = null) => {
  return new Response(JSON.stringify({
    success: false,
    error: {
      message,
      details
    }
  }), {
    status,
    headers: {
      'Content-Type': 'application/json'
    }
  });
};

export const serverErrorResponse = (error) => {
  console.error('Server Error:', error);
  return errorResponse(
    'An unexpected error occurred',
    500,
    process.env.NODE_ENV === 'development' ? error.message : undefined
  );
};
