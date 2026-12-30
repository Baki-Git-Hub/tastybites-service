async function adminLogin(request, response) {
  const mobile = String(request.body.mobile || '').trim();
  if (mobile !== '8122727341') {
    return response.status(401).json({ error: 'Invalid store manager mobile number' });
  }
  return response.json({ authenticated: true, role: 'Store Manager' });
}

module.exports = { adminLogin };
