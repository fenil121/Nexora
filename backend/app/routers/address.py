
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.address import Address

from app.schemas.address import (
    AddressCreate,
    AddressUpdate,
    AddressOut,
)


router = APIRouter(
    prefix="/address",
    tags=["Addresses"]
)


# 1. Create Address
@router.post(
    "/add",
    response_model=AddressOut,
    status_code=status.HTTP_201_CREATED
)
def create_address(
    data: AddressCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if data.is_default:
        db.query(Address).filter(
            Address.user_id == current_user.id
        ).update({"is_default": False})

    else:
        existing_default = db.query(Address).filter(
            Address.user_id == current_user.id,
            Address.is_default == True
        ).first()

        if not existing_default:
            data.is_default = True

    new_address = Address(
        user_id=current_user.id,
        **data.model_dump()
    )

    db.add(new_address)
    db.commit()
    db.refresh(new_address)

    return new_address


# 2. Get All Addresses
@router.get(
    "/",
    response_model=list[AddressOut]
)
def get_addresses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    addresses = db.query(Address).filter(
        Address.user_id == current_user.id
    ).order_by(Address.is_default.desc(), Address.id.desc()).all()

    return addresses


# 3. Get Single Address
@router.get(
    "/get/{address_id}",
    response_model=AddressOut
)
def get_address(
    address_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    address = db.query(Address).filter(
        Address.id == address_id,
        Address.user_id == current_user.id
    ).first()

    if not address:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Address not found."
        )

    return address


# 4. Update Address
@router.put(
    "/update/{address_id}",
    response_model=AddressOut
)
def update_address(
    address_id: int,
    data: AddressUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    address = db.query(Address).filter(
        Address.id == address_id,
        Address.user_id == current_user.id
    ).first()

    if not address:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Address not found."
        )

    update_data = data.model_dump(exclude_unset=True)

    if update_data.get("is_default") is True:
        db.query(Address).filter(
            Address.user_id == current_user.id,
            Address.id != address_id
        ).update({"is_default": False})

    for key, value in update_data.items():
        setattr(address, key, value)

    db.commit()
    db.refresh(address)

    return address


# 5. Delete Address
@router.delete(
    "/delete/{address_id}",
    status_code=status.HTTP_200_OK
)
def delete_address(
    address_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    address = db.query(Address).filter(
        Address.id == address_id,
        Address.user_id == current_user.id
    ).first()

    if not address:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Address not found."
        )

    db.delete(address)
    db.commit()

    return {
        "message": "Address deleted successfully."
    }
