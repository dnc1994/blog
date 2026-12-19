export interface AIResearchResource {
  id: string
  name: string
  description: string
  url: string
}

export const resources: AIResearchResource[] = [
  {
    id: 'history-of-llms',
    name: 'A History of Large Language Models',
    description: 'Traces the academic foundations of modern LLMs through key innovations: distributed word representations, sequence-to-sequence models, attention, transformers, and generative pre-training.',
    url: 'https://gregorygundersen.com/blog/2025/10/01/large-language-models/',
  },
  {
    id: 'deep-learning-not-so-mysterious',
    name: 'Deep Learning Is Not So Mysterious or Different',
    description: 'Andrew Gordon Wilson argues that benign overfitting, double descent, and the benefits of overparameterization are not unique to neural networks, and explains them with soft inductive biases and long-standing frameworks like PAC-Bayes.',
    url: 'https://arxiv.org/abs/2503.02113',
  },
  {
    id: 'llms-cant-jump',
    name: 'Position: LLMs Can’t Jump',
    description: 'Tom Zahavy uses Einstein’s path to General Relativity as a case study to argue that LLMs handle induction and, increasingly, deduction, but lack abduction: the intuitive jump from experience to new axioms. He proposes interactive, physically consistent world models as the missing piece.',
    url: 'https://openreview.net/forum?id=klU4737opt',
  },
  {
    id: 'group-theory-positional-encodings',
    name: 'Using Group Theory to Explore the Space of Positional Encodings for Attention',
    description: 'Alok Puranik at Jane Street asks positional encodings to be linear, translation-invariant and continuous, and shows those constraints force them into a one-parameter matrix group defined by a single generator. Diagonalizable generators recover RoPE (optionally with exponential decay), ALiBi falls out of a defective one, and other defective generators point to unexplored polynomial encodings.',
    url: 'https://blog.janestreet.com/using-group-theory-to-explore-positional-encodings-attention/',
  },
]
