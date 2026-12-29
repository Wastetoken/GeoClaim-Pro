# Publish GeoClaim on Vercel

Install Node.js 24 LTS and open a terminal in the extracted folder containing package.json.
Run `npx vercel@latest login` then `npx vercel@latest deploy --prod`.
Select your account, create a new project called geoclaim-pro, use ./ as the root and accept the Vite settings.
This publishes the project. Keep the .vercel folder locally to link future deployments.

Vercel builds dist and runs api/history.py separately. No keys are needed.
Check the HTTPS URL on a phone. Select a locality and try History → Search.
The path /api/history?src=Books&q=mining should return JSON when Internet Archive is available.
Check hosting quotas and data redistribution rights before public use. Consider rate limiting /api/history in the Vercel firewall. Provider availability varies.
