const container = document.querySelector('.container');
const registerBtn = document.querySelector('.register-btn');
const loginBtn = document.querySelector('.login-btn');

registerBtn.addEventListener('click', () => container.classList.add('active'));
loginBtn.addEventListener('click', () => container.classList.remove('active'));

const verifyBtn = document.getElementById("verify-email-btn");
const emailInput = document.getElementById("reg-email");
const registerSubmitBtn = document.getElementById("register-btn");
const emailVerifiedInput = document.getElementById("email_verified");
const codeInput = document.getElementById("verification-code");

let isCodeSent = false;

verifyBtn.addEventListener("click", async () => {
    const email = emailInput.value.replace(/\s+/g, "").toLowerCase();

    if (!email) {
        alert("Please enter email first");
        return;
    }

    if (!isCodeSent) {
        // --- STEP 1: SEND EMAIL ---
        verifyBtn.innerText = "Sending...";
        verifyBtn.disabled = true;

        try {
            const response = await fetch("/verify-email", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email })
            });
            const data = await response.json();

            if (data.success) {
                alert("Verification code sent to your email!");
                isCodeSent = true;
                verifyBtn.innerText = "Verify Code";
                verifyBtn.disabled = false;
                codeInput.disabled = false;
                codeInput.focus();
            } else {
                alert("Failed to send email: " + (data.message || "Unknown error"));
                verifyBtn.innerText = "Send Verification";
                verifyBtn.disabled = false;
            }
        } catch (error) {
            console.error("Error sending email:", error);
            alert("Network error. Please try again.");
            verifyBtn.innerText = "Send Verification";
            verifyBtn.disabled = false;
        }

    } else {
        // --- STEP 2: VERIFY CODE ---
        const code = codeInput.value.trim();
        if (!code) {
            alert("Please enter the verification code");
            return;
        }

        verifyBtn.innerText = "Verifying...";
        verifyBtn.disabled = true;

        try {
            const response = await fetch("/confirm-code", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, code })
            });
            const data = await response.json();

            if (data.success) {
                alert("Email Verified Successfully! You can now register.");

                // UX Updates
                verifyBtn.innerText = "Verified ✅";
                verifyBtn.style.backgroundColor = "green";
                verifyBtn.disabled = true;
                codeInput.disabled = true;
                emailInput.readOnly = true; // Lock email so they don't change it after verifying

                // Enable Registration
                registerSubmitBtn.disabled = false;
                registerSubmitBtn.style.opacity = "1";
                registerSubmitBtn.style.cursor = "pointer";

                // Backend requirement
                emailVerifiedInput.value = "true";
            } else {
                alert("Verification Failed: " + (data.message || "Invalid code"));
                verifyBtn.innerText = "Verify Code";
                verifyBtn.disabled = false;
            }
        } catch (error) {
            console.error("Error verifying code:", error);
            alert("Network error. Please try again.");
            verifyBtn.innerText = "Verify Code";
            verifyBtn.disabled = false;
        }
    }
});
