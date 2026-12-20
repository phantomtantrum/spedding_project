const sideLinks = document.querySelectorAll('.sidebar .side-menu li a:not(.logout)');

sideLinks.forEach(item => {
    const li = item.parentElement;
    item.addEventListener('click', () => {
        sideLinks.forEach(i => {
            i.parentElement.classList.remove('active');
        })
        li.classList.add('active');
    })
});

const menuBar = document.querySelector('.content nav .bx.bx-menu');
const sideBar = document.querySelector('.sidebar');

// Не на всіх сторінках є сайдбар і пошук (напр. profile.html), тому перевіряємо наявність елементів
if (menuBar && sideBar) {
    menuBar.addEventListener('click', () => {
        sideBar.classList.toggle('close');
    });
}

const searchBtn = document.querySelector('.content nav form .form-input button');
const searchBtnIcon = document.querySelector('.content nav form .form-input button .bx');
const searchForm = document.querySelector('.content nav form');

if (searchBtn) searchBtn.addEventListener('click', function (e) {
    if (window.innerWidth < 576) {
        e.preventDefault();
        searchForm.classList.toggle('show');
        if (searchForm.classList.contains('show')) {
            searchBtnIcon.classList.replace('bx-search', 'bx-x');
        } else {
            searchBtnIcon.classList.replace('bx-x', 'bx-search');
        }
    }
});

if (sideBar && searchForm) window.addEventListener('resize', () => {
    if (window.innerWidth < 768) {
        sideBar.classList.add('close');
    } else {
        sideBar.classList.remove('close');
    }
    if (window.innerWidth > 576) {
        searchBtnIcon.classList.replace('bx-x', 'bx-search');
        searchForm.classList.remove('show');
    }
});

// Some dark part of code
// Some part of light and clear code

var API_URL = 'http://127.0.0.1:8000';
var token = getCookie('token');

function goToLogin() {
    deleteCookie('token');
    window.location.href = 'login.html';
}

// Надсилає POST із токеном; якщо бекенд відповів 401 - повертає на сторінку логіну
function apiPost(path, body) {
    return fetch(API_URL + path, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(Object.assign({'token': token}, body))
    }).then(response => {
        if (response.status === 401) {
            goToLogin();
            throw new Error('Not logged in');
        }
        return response.json();
    });
}

function renderTransactions(transactionList) {
    var transactions = document.getElementById('all_transactions');
    transactions.innerHTML = ``;
    for (const transaction of transactionList || []) {
        transactions.innerHTML += `
        <div class="bottom-data">
            <div class="orders" id="${parseInt(transaction['id'])}">
                <table>
                    <thead>
                        <tr>
                            <th style="padding-right: 10px;">${transaction['amount']}$</th>
                            <th style="padding-right: 25px;">${transaction['date']}</th>
                            <th>${transaction['category']}</th>
                        </tr>
                    </thead>
                </table>
            </div>
            <div class="delete-button-container">
                <button class="delete-button" onclick="deleteTransaction(${parseInt(transaction['id'])})"><img src='images/delete.png' width="40" height="40"></button>
            </div>
        </div>`
    }
}

if (!token) {
    goToLogin();
} else if (document.getElementById('all_transactions')) {
    apiPost('/', {})
        .then(data => {
            var balance = document.getElementById('balance_user');
            balance.innerHTML = `${data['balance']}$`;
            renderTransactions(data['transactions']);
        })
        .catch(error => console.error(error));
}

var searchFormElement = document.getElementById('search');
if (searchFormElement) searchFormElement.addEventListener('submit', function (el) {
    el.preventDefault();
    // На сторінках без списку транзакцій (about.html) шукати нічого
    if (!document.getElementById('all_transactions')) return;
    var date = searchFormElement.date.value;
    apiPost('/search/', {'date': date})
        .then(data => renderTransactions(data['transaction_list']))
        .catch(error => console.error(error));
});

function deleteTransaction(id){
    apiPost('/delete_transaction/', {'id': id})
        .then(data => location.reload())
        .catch(error => console.error(error));
};

var logoutLink = document.querySelector('.sidebar .logout');
if (logoutLink) logoutLink.addEventListener('click', function (el) {
    el.preventDefault();
    goToLogin();
});


function getCookie(name) {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    }


function setCookie(name, value, daysToLive){
    var date = new Date();
    date.setTime(date.getTime() + daysToLive * 24 * 60 * 60 * 1000);
    var expires = `expires=${date.toUTCString()}`;
    document.cookie = `${name}=${value}; ${expires}; path=/`;
}

function deleteCookie(name){
    setCookie(name, '', -1);
}
