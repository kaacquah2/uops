#!/bin/bash

#########################################
# UOP Platform Integration Test Runner
# Runs all integration and unit tests
#########################################

set -e

echo "========================================="
echo "UOP Platform Test Suite"
echo "========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test results
TESTS_PASSED=0
TESTS_FAILED=0

# Run Rust tests
echo "📦 Running Backend Tests (Rust)..."
echo ""

cd src-tauri

if cargo test --all-features; then
    echo -e "${GREEN}✅ Backend tests passed${NC}"
    ((TESTS_PASSED++))
else
    echo -e "${RED}❌ Backend tests failed${NC}"
    ((TESTS_FAILED++))
fi

echo ""
echo "========================================="
echo ""

# Run Frontend tests (if configured)
cd ..

if [ -f "package.json" ]; then
    if grep -q "\"test\":" package.json; then
        echo "🎨 Running Frontend Tests (Jest/Vitest)..."
        echo ""
        
        if npm test; then
            echo -e "${GREEN}✅ Frontend tests passed${NC}"
            ((TESTS_PASSED++))
        else
            echo -e "${RED}❌ Frontend tests failed${NC}"
            ((TESTS_FAILED++))
        fi
        
        echo ""
        echo "========================================="
        echo ""
    fi
fi

# Run integration tests
echo "🔗 Running Integration Tests..."
echo ""

cd src-tauri

if cargo test --test approval_workflow_tests; then
    echo -e "${GREEN}✅ Integration tests passed${NC}"
    ((TESTS_PASSED++))
else
    echo -e "${RED}❌ Integration tests failed${NC}"
    ((TESTS_FAILED++))
fi

cd ..

echo ""
echo "========================================="
echo "Test Summary"
echo "========================================="
echo -e "Passed: ${GREEN}$TESTS_PASSED${NC}"
echo -e "Failed: ${RED}$TESTS_FAILED${NC}"
echo "========================================="
echo ""

if [ $TESTS_FAILED -eq 0 ]; then
    echo -e "${GREEN}🎉 All tests passed! System is ready for deployment.${NC}"
    exit 0
else
    echo -e "${RED}⚠️  Some tests failed. Please review errors above.${NC}"
    exit 1
fi
