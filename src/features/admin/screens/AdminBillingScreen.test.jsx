import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { render } from '../../../test/customRender.jsx';
import AdminBillingScreen from './AdminBillingScreen.jsx';

vi.mock('../useAdmin.js', () => ({ useAdminPlanCatalog: vi.fn() }));

import { useAdminPlanCatalog } from '../useAdmin.js';

describe('AdminBillingScreen', () => {
  it('renders live plan definitions and an explicit boundary instead of fake billing totals', () => {
    useAdminPlanCatalog.mockReturnValue({
      data: [
        { key: 'pro', name: 'Pro', priceMinor: 700000, currency: 'NGN', interval: 'month', available: true, adsEnabled: true },
        { key: 'studio', name: 'Studio', priceMinor: 2000000, currency: 'NGN', interval: 'month', available: true, adsEnabled: false },
      ],
      isLoading: false,
      error: null,
    });
    render(<AdminBillingScreen />);
    expect(screen.getByRole('heading', { name: 'Subscriptions & billing' })).toBeInTheDocument();
    expect(screen.getByText('Pro')).toBeInTheDocument();
    expect(screen.getByText('Studio')).toBeInTheDocument();
    expect(screen.getByText('₦7,000')).toBeInTheDocument();
    expect(screen.getByText(/Organization billing overview is not available yet/i)).toBeInTheDocument();
    expect(screen.getByText(/Payment and subscription states are different/i)).toBeInTheDocument();
  });
});
