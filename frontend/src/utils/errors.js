// Turns any axios error into text a person can read.

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  // No response at all: the backend is down, or CORS/network blocked the call
  if (!error?.response) {
    return 'Cannot reach the server. Check your connection and try again.';
  }

  const data = error.response.data;

  // Backend validation errors look like: { errors: { email: "Email must be valid" } }
  if (data?.errors && typeof data.errors === 'object') {
    const first = Object.values(data.errors)[0];
    if (first) return String(first);
  }

  return data?.message || fallback;
}

// Per-field messages from the backend, e.g. { email: "Email must be valid" }
export function getFieldErrors(error) {
  const errors = error?.response?.data?.errors;
  return errors && typeof errors === 'object' ? errors : {};
}