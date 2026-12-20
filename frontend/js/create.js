var API_URL = 'http://127.0.0.1:8000';
var token = getCookie('token');

if (!token) window.location.href = 'login.html';

function showError(message) {
    document.getElementById('create_error_line').innerText = message;
}

fetch(API_URL + '/create_transaction/')
    .then(response => response.json())
    .then(data => {
        var transactions = document.getElementById('category');
        transactions.innerHTML = ``
        for (const category of data['category_list'] || []) {
            transactions.innerHTML += `<option value="${category['id']}">${category['name']}</option>`;
        };
        if (!transactions.options.length) showError('No categories found. Run "python manage.py migrate" on the backend.');
        }
    )
    .catch(error => showError('Server is not available'));


document.getElementById('transaction_form').addEventListener('submit', function(el){
    el.preventDefault();
    var transactionForm = document.getElementById('transaction_form');
    var amount = transactionForm.amount.value;
    var date = transactionForm.date.value;
    var categoryId = transactionForm.category.value;

    fetch(API_URL + '/create_transaction/', {
        method: 'POST',
        headers: {'Content-type': 'application/json'},
        body: JSON.stringify({'token': token, 'amount': amount, 'date': date, 'category': categoryId})
    })
    .then(response => response.json().then(data => {
        if (response.status === 201) {
            window.location.href = 'main.html';
        } else if (response.status === 401) {
            window.location.href = 'login.html';
        } else {
            // errors: {поле: [повідомлення, ...]}
            let messages = Object.entries(data['errors'] || {}).map(([field, list]) => `${field}: ${list.join(' ')}`);
            showError(messages.length ? messages.join('\n') : (data['message'] || 'Transaction was not created'));
        }
    }))
    .catch(error => showError('Server is not available'));
});



function getCookie(name) {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    }
