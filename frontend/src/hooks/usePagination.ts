import { useMemo, useCallback } from 'react';
import type { PaginationControls } from '../types/dashboard';
import { PAGINATION_CONFIG } from '../constants/app';

interface UsePaginationProps {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  loading?: boolean;
}

export const usePagination = ({
  currentPage,
  totalPages,
  totalCount,
  onPageChange,
  loading = false,
}: UsePaginationProps): PaginationControls & { pageNumbers: (number | string)[] } => {
  const canGoNext = useMemo(() => 
    currentPage < totalPages && !loading, 
    [currentPage, totalPages, loading]
  );
  
  const canGoPrevious = useMemo(() => 
    currentPage > 1 && !loading, 
    [currentPage, loading]
  );

  const goToPage = useCallback((page: number) => {
    if (page >= 1 && page <= totalPages && !loading) {
      onPageChange(page);
    }
  }, [totalPages, onPageChange, loading]);

  const nextPage = useCallback(() => {
    if (canGoNext) {
      onPageChange(currentPage + 1);
    }
  }, [canGoNext, currentPage, onPageChange]);

  const previousPage = useCallback(() => {
    if (canGoPrevious) {
      onPageChange(currentPage - 1);
    }
  }, [canGoPrevious, currentPage, onPageChange]);

  const pageNumbers = useMemo(() => {
    const pages: (number | string)[] = [];
    const maxVisible = PAGINATION_CONFIG.MAX_VISIBLE_PAGES;
    
    if (totalPages <= maxVisible) {
      // Show all pages if total is small
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Show pages around current page
      const startPage = Math.max(1, currentPage - 2);
      const endPage = Math.min(totalPages, currentPage + 2);
      
      // Add first page and ellipsis if needed
      if (startPage > 1) {
        pages.push(1);
        if (startPage > 2) {
          pages.push('...');
        }
      }
      
      // Add visible page range
      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }
      
      // Add ellipsis and last page if needed
      if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
          pages.push('...');
        }
        pages.push(totalPages);
      }
    }
    
    return pages;
  }, [totalPages, currentPage]);

  return {
    currentPage,
    totalPages,
    totalCount,
    goToPage,
    nextPage,
    previousPage,
    canGoNext,
    canGoPrevious,
    pageNumbers,
  };
}; 