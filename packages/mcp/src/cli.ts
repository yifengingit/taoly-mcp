#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './server';

createServer().connect(new StdioServerTransport()).catch(error => {
  console.error(error);
  process.exit(1);
});
