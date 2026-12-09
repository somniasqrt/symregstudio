use distill_core::ast::{BinaryOp, Node, UnaryOp};

pub fn to_latex(node: &Node, names: &[String]) -> String {
    let mut out = String::new();
    write(node, names, &mut out);
    out
}

fn write(node: &Node, names: &[String], out: &mut String) {
    match node {
        Node::Var(i) => {
            let name = &names[*i];
            if name.chars().count() == 1 {
                out.push_str(name);
            } else {
                out.push_str(&format!("\\mathrm{{{}}}", name.replace('_', "\\_")));
            }
        }
        Node::Const(c) => {
            let s = format!("{:.4}", c);
            let s = s.trim_end_matches('0').trim_end_matches('.');
            out.push_str(s);
        }
        Node::Unary(op, a) => match op {
            UnaryOp::Neg => {
                out.push('-');
                wrap(a, names, out, precedence(a) <= 1);
            }
            UnaryOp::Abs => {
                out.push_str("\\left|");
                write(a, names, out);
                out.push_str("\\right|");
            }
            _ => {
                out.push('\\');
                out.push_str(op.symbol());
                wrap(a, names, out, true);
            }
        },
        Node::Binary(op, a, b) => match op {
            BinaryOp::Add => {
                write(a, names, out);
                out.push_str(" + ");
                wrap(b, names, out, starts_with_minus(b));
            }
            BinaryOp::Sub => {
                write(a, names, out);
                out.push_str(" - ");
                wrap(b, names, out, precedence(b) <= 1);
            }
            BinaryOp::Mul => {
                wrap(a, names, out, precedence(a) <= 1);
                out.push_str(" \\cdot ");
                wrap(b, names, out, precedence(b) <= 1);
            }
            BinaryOp::Div => {
                out.push_str("\\frac{");
                write(a, names, out);
                out.push_str("}{");
                write(b, names, out);
                out.push('}');
            }
            BinaryOp::Pow => {
                out.push('{');
                wrap(a, names, out, precedence(a) <= 3);
                out.push_str("}^{");
                write(b, names, out);
                out.push('}');
            }
        },
    }
}

fn wrap(node: &Node, names: &[String], out: &mut String, parens: bool) {
    if parens {
        out.push_str("\\left(");
        write(node, names, out);
        out.push_str("\\right)");
    } else {
        write(node, names, out);
    }
}

fn starts_with_minus(node: &Node) -> bool {
    match node {
        Node::Const(c) => *c < 0.0,
        Node::Unary(UnaryOp::Neg, _) => true,
        Node::Binary(BinaryOp::Add | BinaryOp::Sub, a, _) => starts_with_minus(a),
        Node::Binary(BinaryOp::Mul, a, _) => precedence(a) > 1 && starts_with_minus(a),
        _ => false,
    }
}

fn precedence(node: &Node) -> u8 {
    match node {
        Node::Binary(BinaryOp::Add | BinaryOp::Sub, _, _) => 1,
        Node::Unary(UnaryOp::Neg, _) => 1,
        Node::Binary(BinaryOp::Mul, _, _) => 2,
        Node::Binary(BinaryOp::Pow, _, _) => 3,
        Node::Const(c) if *c < 0.0 => 1,
        _ => 4,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn names() -> Vec<String> {
        vec!["x".to_string(), "hour".to_string()]
    }

    #[test]
    fn test_latex_basic() {
        let tree = Node::binary(
            BinaryOp::Add,
            Node::binary(BinaryOp::Pow, Node::Var(0), Node::Const(2.0)),
            Node::Const(1.0),
        );
        assert_eq!(to_latex(&tree, &names()), "{x}^{2} + 1");
    }

    #[test]
    fn test_latex_parens() {
        let sum = Node::binary(BinaryOp::Add, Node::Var(0), Node::Const(1.0));
        let tree = Node::binary(BinaryOp::Mul, sum, Node::Var(1));
        assert_eq!(
            to_latex(&tree, &names()),
            "\\left(x + 1\\right) \\cdot \\mathrm{hour}"
        );
    }

    #[test]
    fn test_latex_plus_negative_sum() {
        let inner = Node::binary(BinaryOp::Sub, Node::Const(-0.75), Node::Const(6.4));
        let tree = Node::binary(BinaryOp::Add, Node::Var(0), inner);
        assert_eq!(to_latex(&tree, &names()), "x + \\left(-0.75 - 6.4\\right)");
    }

    #[test]
    fn test_latex_frac_and_func() {
        let tree = Node::binary(
            BinaryOp::Div,
            Node::unary(UnaryOp::Sin, Node::Var(0)),
            Node::Const(-2.5),
        );
        assert_eq!(
            to_latex(&tree, &names()),
            "\\frac{\\sin\\left(x\\right)}{-2.5}"
        );
    }
}
