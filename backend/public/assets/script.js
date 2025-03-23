document.addEventListener("DOMContentLoaded", function () {
  const signUpForm = document.getElementById("sign-up-form");
  const signInForm = document.getElementById("sign-in-form");
  const overlay = document.getElementById("overlay");

  const openSignUpButton = document.getElementById("slide-left-button");
  const openSignInButton = document.getElementById("slide-right-button");

  const leftText = document.getElementById("sign-in");
  const rightText = document.getElementById("sign-up");

  const accountForm = document.getElementById("sign-in-info");
  const signinForm = document.getElementById("sign-up-info");

  // Validate email format
  function isValidEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  }

  // Clear error messages
  function clearErrorMessages(form) {
    const errorMessages = form.querySelectorAll('.error-message');
    errorMessages.forEach(msg => {
      msg.textContent = ''; // Clear the message
      msg.style.display = 'none'; // Hide the message
    });
  }

  // Validate Sign Up fields
  function validateSignUp(name, email, password) {
    clearErrorMessages(signUpForm);
    let isValid = true;

    if (!name) {
      document.getElementById("sign-up-name-error").textContent = "Name is required.";
      document.getElementById("sign-up-name-error").style.display = "block";
      isValid = false;
    }
    if (!email || !isValidEmail(email)) {
      document.getElementById("sign-up-email-error").textContent = "Please enter a valid email address.";
      document.getElementById("sign-up-email-error").style.display = "block";
      isValid = false;
    }
    if (!password || password.length < 6) {
      document.getElementById("sign-up-password-error").textContent = "Password must be at least 6 characters long.";
      document.getElementById("sign-up-password-error").style.display = "block";
      isValid = false;
    }
    return isValid;
  }

  // Handle Registration (Sign Up)
  signUpForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    
    const name = signUpForm.elements[0].value;
    const email = signUpForm.elements[1].value;
    const password = signUpForm.elements[2].value;

    if (!validateSignUp(name, email, password)) {
      return; // Stop submission if validation fails
    }

    try {
      const response = await fetch("http://localhost:5000/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password })
        
      });

      const data = await response.json();
      if (response.ok) {
        showAlert("Registration successful! Redirecting to login...","success");

        signUpForm.reset();
        setTimeout(() => openSignIn(), 1500); // Automatically switch to login form
      } else {
        showAlert(data.error, "error");
      }
    } catch (error) {
      console.error("Error:", error);
      showAlert("Something went wrong. Please try again.","info");
    }
  });

  // Validate Sign In fields
  function validateSignIn(email, password) {
    clearErrorMessages(signInForm);
    let isValid = true;

    if (!email || !isValidEmail(email)) {
      document.getElementById("sign-in-email-error").textContent = "Please enter a valid email address.";
      document.getElementById("sign-in-email-error").style.display = "block";
      isValid = false;
    }
    if (!password) {
      document.getElementById("sign-in-password-error").textContent = "Password is required.";
      document.getElementById("sign-in-password-error").style.display = "block";
      isValid = false;
    }
    return isValid;
  }

// Handle Login
signInForm.addEventListener("submit", async (e) => {
  e.preventDefault();
    
  const email = signInForm.elements[0].value;
  const password = signInForm.elements[1].value;
  
  if (!validateSignIn(email, password)) {
    return; // Stop submission if validation fails
  }
  
  try {
    const response = await fetch("http://localhost:5000/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    
    const data = await response.json();
    if (response.ok) {
      console.log('Username set in session:', data.username);
      console.log('userId set in session:', data.userId);
      
      // Store user data in session storage
      sessionStorage.setItem('username', data.username);
      sessionStorage.setItem('userId', data.userId);
      sessionStorage.setItem('isAdmin', data.isAdmin); // Store admin status
      console.log('Session storage:', sessionStorage.getItem('username'));
      
      signInForm.reset();
      
      // Redirect based on admin status
      if (data.isAdmin) {
        window.location.href = "/admin/dashboard.html"; // Redirect to admin dashboard
      } else {
        window.location.href = "home.html"; // Redirect to regular home page
      }
    } else {
      showAlert(data.error, "error");
    }
  } catch (error) {
    console.error("Error:", error);
    showAlert("Something went wrong. Please try again.", "info");
  }
});

  // Slide animation for sign up form
  openSignUp = () => {
    leftText.classList.remove("overlay-text-left-animation-out");
    overlay.classList.remove("open-sign-in");
    rightText.classList.remove("overlay-text-right-animation");
    accountForm.classList.add("form-left-slide-out");
    rightText.classList.add("overlay-text-right-animation-out");
    overlay.classList.add("open-sign-up");
    leftText.classList.add("overlay-text-left-animation");
    setTimeout(() => {
      accountForm.style.display = "none";
    }, 700);
    setTimeout(() => {
      signinForm.style.display = "flex";
    }, 200);
  };

  // Slide animation for sign in form
  openSignIn = () => {
    rightText.classList.remove("overlay-text-right-animation-out");
    overlay.classList.remove("open-sign-up");
    leftText.classList.remove("overlay-text-left-animation");
    signinForm.classList.add("form-left-slide-out");
    leftText.classList.add("overlay-text-left-animation-out");
    overlay.classList.add("open-sign-in");
    accountForm.classList.add("overlay-text-right-animation");
    setTimeout(() => {
      signinForm.style.display = "none";
    }, 700);
    setTimeout(() => {
      accountForm.style.display = "flex";
    }, 200);
  };

  openSignUpButton.addEventListener("click", openSignUp);
  openSignInButton.addEventListener("click", openSignIn);
});
