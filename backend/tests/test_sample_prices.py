import datetime

from app import crud, models, schemas

SAMPLE_AT = datetime.datetime(2026, 9, 20, 17, 28)
REAL_AT = datetime.datetime(2026, 9, 21, 1, 0)


def test_sample_prices_are_kept_but_not_counted(db_session):
    product = models.Product(name="sample", brand="x", category="ball", slug="sample")
    db_session.add(product)
    db_session.commit()

    crud.add_price(db_session, product, 5980, recorded_at=SAMPLE_AT)
    crud.add_price(db_session, product, 7300, recorded_at=REAL_AT)

    assert product.lowest_price == 7300
    assert [h.price for h in crud.get_price_history(db_session, product.id)] == [7300]
    db_session.refresh(product)
    assert [h.price for h in schemas.ProductDetailOut.model_validate(product).price_history] == [7300]
    assert db_session.query(models.PriceHistory).count() == 2
