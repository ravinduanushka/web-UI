import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { OnboardingDetails } from '@/types';
import { useSession } from '@/auth/session';
import OnboardingPage from './OnboardingPage';

const newAccount = { name: 'Kasun Fernando', firstName: 'Kasun', lastName: 'Fernando', email: 'kasun@example.com' };

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/onboarding']}>
      <Routes>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/login" element={<p>Login page</p>} />
        <Route path="/mentor/profile" element={<p>Mentor profile editor</p>} />
        <Route path="/student" element={<p>Student home</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

// the radix select keeps a hidden native select in sync for form data
function choose(container: HTMLElement, name: string, value: string) {
  fireEvent.change(container.querySelector(`select[name="${name}"]`)!, { target: { value } });
}

// stands in for the register call, the store then holds the new user
const register = vi.fn(async (details: OnboardingDetails) => {
  useSession.setState({
    newAccount: null,
    needsDetails: false,
    user: { id: 'u1', name: `${details.firstName} ${details.lastName}`, email: newAccount.email, avatarUrl: null, role: details.role },
  });
});

describe('OnboardingPage', () => {
  beforeEach(() => {
    register.mockClear();
    useSession.setState({ user: null, newAccount: null, needsDetails: false, status: 'ready', completeOnboarding: register });
  });

  it('sends people without a new account to log in', () => {
    renderPage();
    expect(screen.getByText('Login page')).toBeTruthy();
  });

  it('offers only student and mentor', () => {
    useSession.setState({ newAccount });
    renderPage();
    expect(screen.getAllByRole('radio').map((r) => r.textContent)).toEqual([
      expect.stringContaining('student'),
      expect.stringContaining('mentor'),
    ]);
    expect(screen.queryByText(/admin/i)).toBeNull();
  });

  it('a new mentor fills the details and lands on the profile editor', async () => {
    useSession.setState({ newAccount });
    const { container } = renderPage();
    fireEvent.click(screen.getByRole('radio', { name: /i'm a mentor/i }));
    fireEvent.click(screen.getByRole('button', { name: /continue/i }));
    fireEvent.change(screen.getByLabelText(/job title/i), { target: { value: 'Engineer' } });
    fireEvent.change(screen.getByLabelText(/organisation/i), { target: { value: 'WSO2' } });
    choose(container, 'field', 'Software Engineering');
    fireEvent.change(screen.getByLabelText(/years of experience/i), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText(/about you/i), { target: { value: 'I help students into tech.' } });
    fireEvent.click(screen.getByRole('button', { name: /set up my mentor profile/i }));
    expect(await screen.findByText('Mentor profile editor')).toBeTruthy();
    expect(register).toHaveBeenCalledWith(expect.objectContaining({ role: 'MENTOR', title: 'Engineer', experienceYears: 5 }));
  });

  it('shows what is missing next to each field and does not save', () => {
    useSession.setState({ newAccount });
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /start finding mentors/i }));
    expect(screen.getByText('Enter your university')).toBeTruthy();
    expect(screen.getByText('Choose your academic year')).toBeTruthy();
    expect(screen.getByLabelText(/faculty/i).getAttribute('aria-invalid')).toBe('true');
    expect(register).not.toHaveBeenCalled();
  });

  it('shows the failure and stays on the form', async () => {
    register.mockRejectedValueOnce(new Error('The server could not be reached.'));
    useSession.setState({ newAccount });
    const { container } = renderPage();
    fireEvent.click(screen.getByRole('button', { name: /continue/i }));
    fireEvent.change(screen.getByLabelText(/university/i), { target: { value: 'SLIIT' } });
    fireEvent.change(screen.getByLabelText(/faculty/i), { target: { value: 'Computer Science' } });
    choose(container, 'year', '2nd year');
    fireEvent.click(screen.getByRole('button', { name: /start finding mentors/i }));
    expect(await screen.findByText('The server could not be reached.')).toBeTruthy();
  });

  it('asks a registered student with no saved details for the details step only', async () => {
    useSession.setState({
      user: { id: 'u1', name: 'Kasun Fernando', email: newAccount.email, avatarUrl: null, role: 'STUDENT' },
      needsDetails: true,
    });
    const { container } = renderPage();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByRole('button', { name: /back/i })).toBeNull();
    fireEvent.change(screen.getByLabelText(/university/i), { target: { value: 'SLIIT' } });
    fireEvent.change(screen.getByLabelText(/faculty/i), { target: { value: 'Computing' } });
    choose(container, 'year', '1st year');
    fireEvent.click(screen.getByRole('button', { name: /start finding mentors/i }));
    expect(await screen.findByText('Student home')).toBeTruthy();
    expect(register).toHaveBeenCalledWith(expect.objectContaining({ role: 'STUDENT', university: 'SLIIT', academicYear: 1 }));
  });
});
