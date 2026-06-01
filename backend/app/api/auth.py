from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app import crud, schemas
from app.api.deps import get_current_user, get_db_dep
from app.core.security import create_access_token, create_refresh_token, decode_token

router = APIRouter()


@router.post("/token", response_model=schemas.Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db_dep)) -> dict:
    user = crud.authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect username or password")

    access = create_access_token(str(user.id), extra={"role": user.role.value})
    refresh = create_refresh_token(str(user.id), extra={"role": user.role.value})
    crud.create_audit_log(db, actor_id=user.id, action="AUTH_LOGIN", target_type="user", target_id=user.id)
    return {"access_token": access, "refresh_token": refresh, "token_type": "bearer"}


@router.post("/refresh", response_model=schemas.Token)
def refresh_access_token(payload: schemas.RefreshTokenRequest, db: Session = Depends(get_db_dep)) -> dict:
    try:
        data = decode_token(payload.refresh_token)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token") from exc

    if data.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token required")

    user_id = data.get("sub")
    user = crud.get_user(db, int(user_id)) if user_id else None
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    access = create_access_token(str(user.id), extra={"role": user.role.value})
    new_refresh = create_refresh_token(str(user.id), extra={"role": user.role.value})
    return {"access_token": access, "refresh_token": new_refresh, "token_type": "bearer"}


@router.get("/me", response_model=schemas.UserRead)
def current_user_me(current_user=Depends(get_current_user)):
    return current_user
