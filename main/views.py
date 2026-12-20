from decimal import Decimal, InvalidOperation

from django.http import JsonResponse
from django.views import View
import json

import jwt
from main.db_communicate import get_transaction_categories, get_transactions_by_day, get_user_transactions

from spending.settings import SECRET_KEY
from .models import User, Transaction, INCOME_CATEGORY_ID
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from .forms import TransactionForm


class AuthError(Exception):
    pass


def read_json(request):
    try:
        data = json.loads(request.body.decode('utf-8'))
    except ValueError:
        return {}
    return data if isinstance(data, dict) else {}


def get_jwt_data(data):
    """Повертає вміст токена або кидає AuthError, якщо токена немає чи він недійсний."""
    try:
        jwt_data = jwt.decode(data.get('token') or '', SECRET_KEY, algorithms=['HS256'])
        jwt_data['user_id']
    except (jwt.InvalidTokenError, KeyError):
        raise AuthError()
    return jwt_data


def unauthorized():
    return JsonResponse({'message': 'You are not logged in'}, status=401)


@method_decorator(csrf_exempt, name='dispatch')
class MainView(View):

    def post(self, request):
        try:
            jwt_data = get_jwt_data(read_json(request))
            user = User.objects.get(pk=jwt_data['user_id'])
        except (AuthError, User.DoesNotExist):
            return unauthorized()

        transaction_data = get_user_transactions(user.id)

        data = {
            'message': 'User has found successfully',
            'balance': user.balance,
            'transactions': transaction_data
        }

        return JsonResponse(data, status=200)


@method_decorator(csrf_exempt, name='dispatch')
class DeleteTransactionView(View):
    def post(self, request):
        try:
            data = read_json(request)
            jwt_data = get_jwt_data(data)
            # Видаляти можна лише власні транзакції
            transaction = Transaction.objects.get(id=int(data['id']), user_id=jwt_data['user_id'])
            transaction.delete()
            return JsonResponse({'message': 'Successful delete'}, status=202)
        except AuthError:
            return unauthorized()
        except Transaction.DoesNotExist:
            return JsonResponse({'message': 'Transaction not found'}, status=404)
        except Exception as err:
            return JsonResponse({'message': f'Error - {err}'}, status=400)


@method_decorator(csrf_exempt, name='dispatch')
class HistoryViev(View):
    def post(self, request):
        try:
            jwt_data = get_jwt_data(read_json(request))
            transactions = get_transactions_by_day(user_id=jwt_data['user_id'])

            data = {
                'message': 'Transactions retrieved successfully',
                'transactions': transactions
            }

            return JsonResponse(data, status=200)

        except AuthError:
            return unauthorized()
        except Exception as error:
            return JsonResponse({'message': f'{error}'}, status=400)


@method_decorator(csrf_exempt, name='dispatch')
class CreateTransactionView(View):

    def get(self, request):
        try:
            category_list = get_transaction_categories()
            return JsonResponse({'message': 'Data has found suuccesful', 'category_list': category_list}, status=200)
        except Exception as err:
            return JsonResponse({'message': f'Error - {err}'}, status=500)

    def post(self, request):
        data = read_json(request)
        try:
            user_id = get_jwt_data(data)['user_id']
        except AuthError:
            return unauthorized()

        try:
            amount = abs(Decimal(str(data.get('amount'))))
            category_id = int(data.get('category'))
        except (InvalidOperation, TypeError, ValueError):
            return JsonResponse({'message': 'Enter a valid amount and choose a category'}, status=400)
        if not amount.is_finite() or amount == 0:
            return JsonResponse({'message': 'Amount must be greater than zero'}, status=400)

        # Усе, крім доходу, зберігається як витрата (з мінусом)
        if category_id != INCOME_CATEGORY_ID:
            amount = -amount
        form = TransactionForm({'amount': amount, 'date': data.get('date'), 'category': category_id, 'user': user_id})
        if form.is_valid():
            transaction = form.save()
            return JsonResponse({'message': 'Success creating', 'transaction_id': transaction.id}, status=201)
        else:
            errors = {field: list(field_errors) for field, field_errors in form.errors.items()}
            return JsonResponse({'message': 'Bad Form request', 'errors': errors}, status=400)


@method_decorator(csrf_exempt, name='dispatch')
class SearchTransactionsView(View):

    def post(self, request):
        try:
            data = read_json(request)
            jwt_data = get_jwt_data(data)
            transaction_list = get_user_transactions(jwt_data['user_id'], data.get('date'))

            return JsonResponse({'message': 'Data has found successful', 'transaction_list': transaction_list})

        except AuthError:
            return unauthorized()
        except Exception as err:
            return JsonResponse({'message': f'{err}'}, status=400)


@method_decorator(csrf_exempt, name='dispatch')
class UserProfileView(View):
    def post(self, request):
        try:
            jwt_data = get_jwt_data(read_json(request))
        except AuthError:
            return unauthorized()

        return JsonResponse({'message': 'User info has successful', 'user_info': jwt_data.get('username')}, status=200)
