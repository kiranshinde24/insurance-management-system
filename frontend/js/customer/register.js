// Customer registration — calls backend API

// Redirect already logged-in users
if (localStorage.getItem("loggedIn")) {
  var _u = getLoggedInUser();
  if (_u) {
    if (_u.role === "admin")         window.location.href = "../admin/dashboard.html";
    else if (_u.role === "customer") window.location.href = "dashboard.html";
  }
}

function showError(message) {
  var el = document.getElementById("error-msg");
  el.textContent = message;
  el.style.display = "block";
  setTimeout(function () { el.style.display = "none"; }, 3000);
}

function validatePassword(password) {
  if (password.length < 6)             return "Password must be at least 6 characters.";
  if (!/[a-z]/.test(password))         return "Password must include a lowercase letter.";
  if (!/[A-Z]/.test(password))         return "Password must include an uppercase letter.";
  if (!/[0-9]/.test(password))         return "Password must include a number.";
  if (!/[@#$%^&*!()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password))
                                        return "Password must include a special character.";
  return "";
}


async function doRegister(btn) {
  var fullname = document.getElementById("fullname").value.trim();
  var email    = document.getElementById("email").value.trim();
  var username = document.getElementById("username").value.trim();
  var password = document.getElementById("password").value;
  var confirm  = document.getElementById("confirm-password").value;
  var phone    = document.getElementById("phone").value.trim();
  var city     = document.getElementById("city").value.trim();
  var dob      = document.getElementById("dob").value;
  var pan      = document.getElementById("pan").value.trim().toUpperCase();

  clearFieldErrors(["fullname", "email", "username", "password", "confirm-password", "dob", "phone", "pan"]);

  var missing = false;
  if (!fullname) { markFieldError("fullname", "Required."); missing = true; }
  if (!email)    { markFieldError("email", "Required.");    missing = true; }
  if (!username) { markFieldError("username", "Required."); missing = true; }
  if (!password) { markFieldError("password", "Required."); missing = true; }
  if (!confirm)  { markFieldError("confirm-password", "Required."); missing = true; }
  if (!dob)      { markFieldError("dob", "Required.");      missing = true; }
  if (missing) {
    showError("Name, email, username, password and DOB are required.");
    return;
  }
  if (!isValidEmail(email)) {
    markFieldError("email", "Enter a valid email address.");
    showError("Please enter a valid email address.");
    return;
  }
  if (password !== confirm) {
    markFieldError("password", "Passwords do not match.");
    markFieldError("confirm-password", "Passwords do not match.");
    showError("Passwords do not match.");
    return;
  }
  var pwErr = validatePassword(password);
  if (pwErr) { markFieldError("password", pwErr); showError(pwErr); return; }

  try {
    setButtonLoading(btn, true, "Creating account...");
    var res = await fetch("https://lovely-delight-production-3f5ef917.up.railway.app/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullname: fullname,
        email:    email,
        username: username,
        password: password,
        phone:    phone,
        city:     city,
        dob:      dob,
        pan:      pan,
        
      })
    });

    var data = await res.json();
    setButtonLoading(btn, false);

    if (data.token) {
      setTokens(data.token, data.refreshToken);
      setLoggedInUser({
        id: data.id, name: data.name,
        username: data.username, role: data.role
      });
      window.location.href = "dashboard.html";
    } else {
      // show the server's reason, under the field it belongs to
      var fields = data.fieldErrors || {};
      Object.keys(fields).forEach(function (id) { markFieldError(id, fields[id]); });
      showError(Object.values(fields).join(" ") || data.message || "Registration failed.");
    }

  } catch (e) {
    setButtonLoading(btn, false);
    showError("Cannot connect to server. Make sure backend is running.");
  }
}
