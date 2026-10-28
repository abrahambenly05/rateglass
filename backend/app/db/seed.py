from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert

from app.db.session import SessionLocal
from app.models import Currency, Provider

PROVIDERS = [
    {"code": "ECB", "name": "European Central Bank"},
    {"code": "BI", "name": "Bank Indonesia"},
]

CURRENCIES = [
    {"code": "IDR", "name": "Indonesian Rupiah", "symbol": "Rp"},
    {"code": "USD", "name": "US Dollar", "symbol": "$"},
    {"code": "EUR", "name": "Euro", "symbol": "€"},
    {"code": "SGD", "name": "Singapore Dollar", "symbol": "S$"},
    {"code": "JPY", "name": "Japanese Yen", "symbol": "¥"},
    {"code": "CNY", "name": "Chinese Yuan", "symbol": "¥"},
    {"code": "GBP", "name": "British Pound", "symbol": "£"},
    {"code": "AUD", "name": "Australian Dollar", "symbol": "A$"},
    {"code": "MYR", "name": "Malaysian Ringgit", "symbol": "RM"},
    {"code": "KRW", "name": "South Korean Won", "symbol": "₩"},
    {"code": "SAR", "name": "Saudi Riyal", "symbol": "SAR"},
    {"code": "HKD", "name": "Hong Kong Dollar", "symbol": "HK$"},
    {"code": "THB", "name": "Thai Baht", "symbol": "฿"},
    {"code": "CHF", "name": "Swiss Franc", "symbol": "CHF"},
    {"code": "CAD", "name": "Canadian Dollar", "symbol": "C$"},
    {"code": "NZD", "name": "New Zealand Dollar", "symbol": "NZ$"},
    {"code": "INR", "name": "Indian Rupee", "symbol": "₹"},
    {"code": "PHP", "name": "Philippine Peso", "symbol": "₱"},
    {"code": "SEK", "name": "Swedish Krona", "symbol": "kr"},
    {"code": "NOK", "name": "Norwegian Krone", "symbol": "kr"},
    {"code": "DKK", "name": "Danish Krone", "symbol": "kr"},
]

def seed() -> None:
    with SessionLocal() as db:
        db.execute(
            insert(Provider).values(PROVIDERS).on_conflict_do_nothing(index_elements=["code"])
        )
        db.execute(
            insert(Currency).values(CURRENCIES).on_conflict_do_nothing(index_elements=["code"])
        )
        db.commit()
        
        provider_count = db.scalar(select(func.count()).select_from(Provider))
        currency_count = db.scalar(select(func.count()).select_from(Currency))
        print(f"Seed completed: {provider_count} providers, {currency_count} currencies.")
        
if __name__ == "__main__":
    seed()