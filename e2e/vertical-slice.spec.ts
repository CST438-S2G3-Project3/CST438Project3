import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('login page works and has no serious accessivility violations', async ({
    page,
    request,
}) => {
    const healthResponse = await request.get(
        'http://localhost:8080/actuator/health',
    );

    expect(healthResponse.ok()).toBeTruthy();

    const healthBody = await healthResponse.json();

    expect(healthBody.status).toBe('UP');

    await page.goto('/', {
        waitUntil: 'networkidle',
    });

    await expect(page.getByText('Welcome')).toBeVisible();

    await expect(
        page.getByText('Continue with GitHub', {
            exact: true,
        }),
    ).toBeVisible();

    await expect(
        page.getByText('Continue with Google', {
            exact: true,
        }),
    ).toBeVisible();

    const accessibilityResults = await new AxeBuilder({
        page,
    }).analyze();

    const seriousViolations = accessibilityResults.violations.filter(
        violation =>
            violation.impact === 'serious' ||
            violation.impact === 'critical',
    );

    expect(seriousViolations).toEqual([]);
})