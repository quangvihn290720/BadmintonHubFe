import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { CustomerAuthService } from '../customer/customer-auth.service';

export const customerGuard: CanActivateFn = () => {
  const auth = inject(CustomerAuthService);
  return auth.isLoggedIn() ? true : inject(Router).createUrlTree(['/khach/dang-nhap']);
};
