from pwdlib import PasswordHash

# Password hashing mate recommended secure algorithm setup kare che
password_hash = PasswordHash.recommended()


# Original password ne hashed password ma convert kare che
def hash_password(password: str) -> str:
    return password_hash.hash(password)


# Original password ane database na hashed password ne verify kare che
def verify_password(plain_password: str, hashed_password: str) -> bool:
    return password_hash.verify(plain_password, hashed_password)