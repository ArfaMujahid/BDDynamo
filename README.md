# BDDynamo

![BDDynamo Logo](public/logo.png)

**Intelligent BDD Test Automation Platform**

Transform JIRA tickets into comprehensive BDD test cases with AI-powered analysis and automation.

## 🚀 Features

- **AI-Powered Test Generation**: Automatically generate comprehensive BDD test cases from JIRA tickets
- **JIRA Integration**: Seamless integration with JIRA for ticket analysis and test case creation
- **Intelligent Analysis**: Advanced AI analysis of requirements, acceptance criteria, and comments
- **Multiple LLM Support**: Support for various language models including Claude, GPT, and more
- **Test Case Management**: Review, edit, and manage generated test cases before creation
- **Automated Ticket Creation**: Create JIRA test tickets directly from the platform
- **Dark/Light Theme**: Modern UI with theme switching support

## 🎨 Branding

**BDDynamo** combines:
- **BDD** (Behavior Driven Development) - represented in blue
- **ynamo** (Dynamo - power and energy) - represented in orange/yellow gradient

The logo features a dynamic circular design with a lightning bolt, symbolizing the power and energy of automated test generation.

## 🛠️ Technology Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Styling**: Tailwind CSS, Radix UI components
- **AI Integration**: Multiple LLM providers
- **JIRA Integration**: REST API integration
- **Theme**: next-themes for dark/light mode

## 🚀 Getting Started

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd bddynamo
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Configure your JIRA and LLM provider credentials.

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## ⚙️ Configuration

BDDynamo requires configuration for:

- **JIRA Integration**: Server URL, credentials, and project settings
- **LLM Providers**: API keys and model configurations
- **Langfuse**: Optional observability and analytics

Use the "Configure Tools" button in the application to set up these integrations.

## 📋 Workflow

1. **Analyze**: Input a JIRA ticket URL for analysis
2. **Review Details**: Examine the extracted ticket information
3. **Generate**: Choose to generate test cases or bug tickets
4. **Review**: Edit and refine the generated content
5. **Create**: Generate JIRA tickets from approved test cases
6. **Results**: View created tickets and their status

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.

---

**BDDynamo** - Powering your BDD test automation with AI intelligence.