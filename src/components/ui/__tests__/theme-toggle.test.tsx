import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeToggle } from '../theme-toggle';

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

describe('ThemeToggle Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset DOM classes
    document.documentElement.classList.remove('dark');
  });

  test('renders theme toggle button', () => {
    render(<ThemeToggle />);
    
    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
  });

  test('has proper accessibility attributes', () => {
    render(<ThemeToggle />);
    
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-label');
  });

  test('toggles theme on click', () => {
    render(<ThemeToggle />);
    
    const button = screen.getByRole('button');
    
    // Initial state should be light mode
    expect(button).toHaveAttribute('aria-label', 'Switch to dark mode');
    
    // Click to toggle to dark mode
    fireEvent.click(button);
    
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorageMock.setItem).toHaveBeenCalledWith('theme', 'dark');
  });

  test('respects saved theme preference from localStorage', () => {
    localStorageMock.getItem.mockReturnValue('dark');
    
    render(<ThemeToggle />);
    
    expect(document.documentElement).toHaveClass('dark');
  });

  test('respects system preference when no saved theme', () => {
    localStorageMock.getItem.mockReturnValue(null);
    
    // Mock system preference for dark mode
    window.matchMedia = jest.fn().mockImplementation(query => ({
      matches: query === '(prefers-color-scheme: dark)',
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    }));
    
    render(<ThemeToggle />);
    
    expect(document.documentElement).toHaveClass('dark');
  });

  test('applies correct size classes', () => {
    const { rerender } = render(<ThemeToggle size="sm" />);
    
    let button = screen.getByRole('button');
    expect(button).toHaveClass('h-9');
    
    rerender(<ThemeToggle size="lg" />);
    button = screen.getByRole('button');
    expect(button).toHaveClass('h-14');
  });

  test('shows correct icon based on theme', () => {
    render(<ThemeToggle />);
    
    const button = screen.getByRole('button');
    
    // In light mode, should show sun icon (visible) and moon icon (hidden)
    const sunIcon = button.querySelector('[class*="rotate-0"][class*="scale-100"][class*="opacity-100"]');
    const moonIcon = button.querySelector('[class*="-rotate-90"][class*="scale-0"][class*="opacity-0"]');
    
    expect(sunIcon).toBeInTheDocument();
    expect(moonIcon).toBeInTheDocument();
  });

  test('handles keyboard events correctly', () => {
    render(<ThemeToggle />);
    
    const button = screen.getByRole('button');
    
    // Should respond to Enter key
    fireEvent.keyDown(button, { key: 'Enter' });
    expect(document.documentElement).toHaveClass('dark');
    
    // Should respond to Space key
    fireEvent.keyDown(button, { key: ' ' });
    expect(document.documentElement).not.toHaveClass('dark');
  });

  test('applies custom className', () => {
    render(<ThemeToggle className="custom-toggle" />);
    
    const button = screen.getByRole('button');
    expect(button).toHaveClass('custom-toggle');
  });
});