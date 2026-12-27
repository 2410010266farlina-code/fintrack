
const authScreen = document.getElementById("authScreen");
const appShell = document.querySelector(".app-shell");

const authForm = document.getElementById("authForm");
const authTitle = document.getElementById("authTitle");
const authDescription = document.getElementById("authDescription");
const authSubmit = document.getElementById("authSubmit");
const authToggle = document.getElementById("authToggle");
const authSwitch = document.getElementById("authSwitch");
const authMessage = document.getElementById("authMessage");

let isRegister = false;

function showApp() {
    authScreen.classList.add("auth-hidden");
    appShell.classList.remove("auth-hidden");
}

function showAuth() {
    appShell.classList.add("auth-hidden");
    authScreen.classList.remove("auth-hidden");
}

authToggle.addEventListener("click", () => {
    isRegister = !isRegister;
    authMessage.textContent = "";

    if (isRegister) {
        authTitle.textContent = "Buat akun FinTrack";
        authDescription.textContent = "Daftar untuk mulai mengelola keuanganmu.";
        authSubmit.textContent = "Daftar";
        authSwitch.innerHTML =
            'Sudah punya akun? <button type="button" id="authToggle">Masuk sekarang</button>';
    } else {
        authTitle.textContent = "Selamat datang kembali!";
        authDescription.textContent = "Masuk untuk mengelola keuanganmu.";
        authSubmit.textContent = "Masuk";
        authSwitch.innerHTML =
            'Belum punya akun? <button type="button" id="authToggle">Daftar sekarang</button>';
    }

    document.getElementById("authToggle").addEventListener("click", () => {
        authToggle.click();
    });
});

authForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("authEmail").value.trim();
    const password = document.getElementById("authPassword").value;

    authMessage.textContent = "";
    authSubmit.disabled = true;
    authSubmit.textContent = "Memproses...";

    try {
        let result;

        if (isRegister) {
            result = await supabaseClient.auth.signUp({
                email,
                password
            });

            if (result.error) throw result.error;

            if (result.data.session) {
    showApp();
    await loadTransactions();
} 
            else {
                authMessage.style.color = "#39866a";
                authMessage.textContent =
                    "Registrasi berhasil. Silakan periksa email untuk konfirmasi akun.";
            }
        } else {
            result = await supabaseClient.auth.signInWithPassword({
                email,
                password
            });

            if (result.error) throw result.error;

            showApp();
            await loadTransactions();
        }
    } catch (error) {
        authMessage.style.color = "#d45d70";
        authMessage.textContent = error.message;
    } finally {
        authSubmit.disabled = false;
        authSubmit.textContent = isRegister ? "Daftar" : "Masuk";
    }
});

// Periksa apakah pengguna sudah memiliki sesi login
async function checkSession() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
        authMessage.textContent = error.message;
        showAuth();
        return;
    }

    if (data.session) {
    showApp();
    await loadTransactions();
} else {
    showAuth();
}
}

checkSession();

// Fungsi logout
const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
        const confirmed = confirm(
            "Apakah kamu yakin ingin keluar dari akun?"
        );

        if (!confirmed) return;

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            console.error("Gagal logout:", error);
            alert("Gagal keluar dari akun. Silakan coba lagi.");
            return;
        }

        showAuth();
        authMessage.textContent = "Kamu berhasil keluar dari akun.";
        authMessage.style.color = "#39866a";
    });
}