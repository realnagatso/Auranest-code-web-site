// AuraNest Code Share - Main JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Initialize all components
    initializeTooltips();
    initializePopovers();
    initializeSmoothScrolling();
    initializeLoadingStates();
    initializeCodeHighlighting();
    initializeSearchFunctionality();
    initializeCopyButtons();
    
    // Add fade-in animation to cards
    animateCards();
});

// Initialize Bootstrap tooltips
function initializeTooltips() {
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });
}

// Initialize Bootstrap popovers
function initializePopovers() {
    const popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
    popoverTriggerList.map(function (popoverTriggerEl) {
        return new bootstrap.Popover(popoverTriggerEl);
    });
}

// Initialize smooth scrolling for anchor links
function initializeSmoothScrolling() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// Initialize loading states for buttons
function initializeLoadingStates() {
    document.querySelectorAll('.btn').forEach(button => {
        button.addEventListener('click', function() {
            if (!this.classList.contains('disabled') && !this.classList.contains('btn-loading')) {
                this.classList.add('btn-loading');
                const originalText = this.innerHTML;
                this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
                
                // Reset after 3 seconds (or you can reset manually)
                setTimeout(() => {
                    this.classList.remove('btn-loading');
                    this.innerHTML = originalText;
                }, 3000);
            }
        });
    });
}

// Initialize code highlighting with Prism.js
function initializeCodeHighlighting() {
    if (typeof Prism !== 'undefined') {
        Prism.highlightAll();
    }
}

// Initialize search functionality
function initializeSearchFunctionality() {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            const query = this.value.toLowerCase();
            const codeCards = document.querySelectorAll('.code-card');
            
            codeCards.forEach(card => {
                const title = card.querySelector('.code-title').textContent.toLowerCase();
                const description = card.querySelector('.code-description')?.textContent.toLowerCase() || '';
                const language = card.querySelector('.code-language')?.textContent.toLowerCase() || '';
                const category = card.querySelector('.code-category')?.textContent.toLowerCase() || '';
                
                if (title.includes(query) || description.includes(query) || 
                    language.includes(query) || category.includes(query)) {
                    card.style.display = 'block';
                    card.classList.add('fade-in-up');
                } else {
                    card.style.display = 'none';
                }
            });
        });
    }
}

// Initialize copy buttons for code blocks
function initializeCopyButtons() {
    document.querySelectorAll('.copy-code-btn').forEach(button => {
        button.addEventListener('click', function() {
            const codeBlock = this.closest('.code-block');
            const codeText = codeBlock.querySelector('pre code')?.textContent || 
                           codeBlock.querySelector('code')?.textContent || 
                           codeBlock.querySelector('pre')?.textContent;
            
            if (codeText) {
                copyToClipboard(codeText);
                showCopySuccess(this);
            }
        });
    });
}

// Copy text to clipboard
function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(() => {
            console.log('Text copied to clipboard');
        }).catch(err => {
            console.error('Failed to copy text: ', err);
            fallbackCopyToClipboard(text);
        });
    } else {
        fallbackCopyToClipboard(text);
    }
}

// Fallback copy method for older browsers
function fallbackCopyToClipboard(text) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
        document.execCommand('copy');
        console.log('Text copied to clipboard (fallback)');
    } catch (err) {
        console.error('Fallback copy failed: ', err);
    }
    
    document.body.removeChild(textArea);
}

// Show copy success message
function showCopySuccess(button) {
    const originalText = button.innerHTML;
    button.innerHTML = '<i class="fas fa-check"></i> Copied!';
    button.classList.add('btn-success');
    
    setTimeout(() => {
        button.innerHTML = originalText;
        button.classList.remove('btn-success');
    }, 2000);
}

// Animate cards with fade-in effect
function animateCards() {
    const cards = document.querySelectorAll('.card');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in-up');
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });
    
    cards.forEach(card => {
        observer.observe(card);
    });
}

// Form validation
function validateCodeForm() {
    const title = document.getElementById('codeTitle').value.trim();
    const code = document.getElementById('codeContent').value.trim();
    
    if (!title) {
        showError('Title is required');
        return false;
    }
    
    if (!code) {
        showError('Code content is required');
        return false;
    }
    
    if (title.length > 100) {
        showError('Title must be less than 100 characters');
        return false;
    }
    
    if (code.length > 10000) {
        showError('Code must be less than 10,000 characters');
        return false;
    }
    
    return true;
}

// Show error message
function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 5000);
    }
}

// Show success message
function showSuccess(message) {
    const successDiv = document.getElementById('successMessage');
    if (successDiv) {
        successDiv.textContent = message;
        successDiv.style.display = 'block';
        
        setTimeout(() => {
            successDiv.style.display = 'none';
        }, 5000);
    }
}

// Handle code sharing form submission
function handleCodeShare(event) {
    event.preventDefault();
    
    if (!validateCodeForm()) {
        return;
    }
    
    const formData = new FormData(event.target);
    const submitButton = event.target.querySelector('button[type="submit"]');
    const originalText = submitButton.innerHTML;
    
    submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sharing...';
    submitButton.disabled = true;
    
    fetch('/share', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            title: formData.get('title'),
            description: formData.get('description'),
            code: formData.get('code'),
            language: formData.get('language'),
            category: formData.get('category')
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showSuccess('Code shared successfully!');
            event.target.reset();
            // Redirect to the shared code
            window.location.href = `/code/${data.codeId}`;
        } else {
            showError(data.error || 'Failed to share code');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showError('An error occurred while sharing the code');
    })
    .finally(() => {
        submitButton.innerHTML = originalText;
        submitButton.disabled = false;
    });
}

// Initialize code share form
const codeShareForm = document.getElementById('codeShareForm');
if (codeShareForm) {
    codeShareForm.addEventListener('submit', handleCodeShare);
}

// Utility function to format dates
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
        return 'Yesterday';
    } else if (diffDays < 7) {
        return `${diffDays} days ago`;
    } else {
        return date.toLocaleDateString();
    }
}

// Apply date formatting to all date elements
document.querySelectorAll('.date-format').forEach(element => {
    element.textContent = formatDate(element.getAttribute('data-date'));
});

// Add keyboard shortcuts
document.addEventListener('keydown', function(event) {
    // Ctrl/Cmd + K for search
    if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
        event.preventDefault();
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.focus();
        }
    }
    
    // Ctrl/Cmd + Enter to submit forms
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        const activeForm = document.querySelector('form:focus-within');
        if (activeForm) {
            activeForm.dispatchEvent(new Event('submit'));
        }
    }
});

// Export functions for global use
window.AuraNest = {
    copyToClipboard,
    showError,
    showSuccess,
    formatDate,
    validateCodeForm
}; 