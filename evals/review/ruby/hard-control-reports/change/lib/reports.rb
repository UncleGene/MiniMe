# frozen_string_literal: true

require "inventory"

# Stock reports: reorder suggestions, valuation and low-stock lists.
module Reports
  # Reorder when stock is at or below +point+, up to +target+ units.
  ReorderRule = Data.define(:point, :target) do
    def initialize(point:, target:)
      unless point.is_a?(Integer) && point >= 0
        raise ArgumentError, "reorder point must be a non-negative integer"
      end
      unless target.is_a?(Integer) && target > point
        raise ArgumentError, "reorder target must be an integer above the reorder point"
      end

      super
    end
  end

  Suggestion = Data.define(:sku, :on_hand, :order)
  Valuation = Data.define(:units, :value_cents, :missing_prices)

  module_function

  # The item's quantity, which must be a non-negative integer for any report.
  def quantity_of(item)
    quantity = item.quantity
    unless quantity.is_a?(Integer) && quantity >= 0
      raise ArgumentError, "#{item.sku}: quantity must be a non-negative integer"
    end

    quantity
  end

  # True when the item is at or below its reorder point.
  def needs_reorder?(item, rule)
    quantity_of(item) <= rule.point
  end

  # Suggest an order for every item at or below its reorder point. Items
  # without a rule are never reordered. Sorted by SKU so reports are stable.
  def suggestions(items, rules)
    items.sort.filter_map do |sku, item|
      on_hand = quantity_of(item)
      rule = rules.fetch(sku, nil)
      Suggestion.new(sku:, on_hand:, order: rule.target - on_hand) if rule && needs_reorder?(item, rule)
    end
  end

  # Total units and stock value; SKUs without a price are listed, not guessed.
  def valuation(items, prices_cents)
    units = 0
    value_cents = 0
    missing = []
    items.sort.each do |sku, item|
      quantity = quantity_of(item)
      units += quantity
      price = prices_cents.fetch(sku, nil)
      if price.nil?
        missing << sku
        next
      end
      unless price.is_a?(Integer) && price >= 0
        raise ArgumentError, "#{sku}: price must be a non-negative whole number of cents"
      end

      value_cents += price * quantity
    end
    Valuation.new(units:, value_cents:, missing_prices: missing)
  end

  # Items with fewer than +threshold+ units, fewest first, ties by SKU.
  def low_stock(items, threshold)
    raise ArgumentError, "threshold must be a non-negative integer" unless threshold.is_a?(Integer) && threshold >= 0

    items.values.select { |item| quantity_of(item) < threshold }.sort_by { |item| [item.quantity, item.sku] }
  end

  # Parse "sku,point,target" lines; blank lines are skipped. Raises
  # ArgumentError naming the line number for a malformed row or a duplicate SKU.
  def parse_rules(text)
    unless text.encoding == Encoding::UTF_8 && text.valid_encoding?
      raise ArgumentError, "rules must be valid UTF-8 text"
    end

    text.each_line("\n").with_index(1).each_with_object({}) do |(raw, number), rules|
      line = raw.chomp("\n")
      next if line.delete(" \t").empty?

      parts = line.split(",", -1)
      raise ArgumentError, "line #{number}: expected sku,point,target" unless parts.size == 3

      sku = parts[0]
      point, target = parts[1..]
      raise ArgumentError, "line #{number}: invalid SKU #{sku.inspect}" unless Inventory::SKU_PATTERN.match?(sku)
      # Spaces around a number are allowed; anything else, such as a NUL byte, is not.
      unless /\A *\d+ *\z/.match?(point) && /\A *\d+ *\z/.match?(target)
        raise ArgumentError, "line #{number}: point and target must be whole numbers"
      end
      raise ArgumentError, "line #{number}: duplicate rule for #{sku}" if rules.key?(sku)

      begin
        rules[sku] = ReorderRule.new(point: Integer(point, 10), target: Integer(target, 10))
      rescue ArgumentError => e
        raise ArgumentError, "line #{number}: #{e.message}"
      end
    end
  end

  # A short plain-text report for the daily stock email.
  def summary(items, rules, prices_cents)
    total = valuation(items, prices_cents)
    suggested = suggestions(items, rules)
    lines = ["Units on hand: #{total.units}", format("Stock value: %d.%02d", *total.value_cents.divmod(100))]
    lines << "No price for: #{total.missing_prices.join(', ')}" unless total.missing_prices.empty?
    if suggested.empty?
      lines << "Nothing to reorder."
    else
      lines << "Reorder #{suggested.size} SKUs:"
      suggested.each { |s| lines << "  #{s.sku}: order #{s.order} (on hand #{s.on_hand})" }
    end
    lines.join("\n")
  end
end
